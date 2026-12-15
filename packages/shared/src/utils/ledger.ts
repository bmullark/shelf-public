/** Pure helpers for a group's cost-splitting kitty, shared by web and mobile. */
import type { CreateExpenseInput, Expense, ExpenseDraft, ExpenseDraftAction, Group, LedgerFeedItem, LedgerPerson, LedgerTone, Settlement } from '../types';
import { evenShares, formatMoney, parseMoney } from './money';

const idOf = (ref: unknown): string => (typeof ref === 'string' ? ref : String((ref as { _id?: string })?._id ?? ''));

/** The group's members as people (the API populates `users`). */
export const membersOf = (group: Group): LedgerPerson[] =>
  (group.users as unknown[]).filter((u): u is LedgerPerson => typeof u === 'object' && u !== null);

export const isGroupAdmin = (group: Group, userId: string | undefined): boolean =>
  !!userId && (group.admins as unknown[]).some((a) => idOf(a) === userId);

/** Expenses and payments in one newest-first feed. */
export function ledgerFeed(expenses: Expense[], settlements: Settlement[]): LedgerFeedItem[] {
  return [
    ...expenses.map((expense): LedgerFeedItem => ({ kind: 'expense', at: expense.date, expense })),
    ...settlements.map((settlement): LedgerFeedItem => ({ kind: 'settlement', at: settlement.date, settlement })),
  ].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

/** What an expense did to `me`: positive = I'm owed, negative = I owe, 0 = not involved or square. */
export function myEffect(expense: Expense, me: string): number {
  const owed = expense.participants.find((p) => idOf(p.user) === me)?.owed ?? 0;
  return (idOf(expense.paidBy) === me ? expense.amount : 0) - owed;
}

export const canVoid = (expense: Expense, me: string, admin: boolean): boolean =>
  admin || idOf(expense.paidBy) === me || expense.createdBy === me;

// Add-expense form ------------------------------------------------------------

export const newExpenseDraft = (me: string, memberIds: string[]): ExpenseDraft => ({
  description: '',
  amountText: '',
  paidBy: me,
  splitType: 'equal',
  participants: memberIds,
  shares: {},
});

export function expenseReducer(draft: ExpenseDraft, action: ExpenseDraftAction): ExpenseDraft {
  switch (action.type) {
    case 'set':
      return { ...draft, [action.field]: action.value };
    case 'splitType':
      return { ...draft, splitType: action.value };
    case 'toggle':
      return {
        ...draft,
        participants: draft.participants.includes(action.userId)
          ? draft.participants.filter((id) => id !== action.userId)
          : [...draft.participants, action.userId],
      };
    case 'share':
      return { ...draft, shares: { ...draft.shares, [action.userId]: action.value } };
  }
}

/** Each participant's share in cents as the form currently stands (equal: as the server will split it). */
export function draftShares(draft: ExpenseDraft, currency: string): Record<string, number | null> {
  const amount = parseMoney(draft.amountText, currency) ?? 0;
  if (draft.splitType === 'equal') return evenShares(amount, draft.participants);
  return Object.fromEntries(draft.participants.map((id) => [id, draft.shares[id]?.trim() ? parseMoney(draft.shares[id], currency) : 0]));
}

/** The API payload, or the first thing the person still needs to fix. */
export function toExpenseInput(draft: ExpenseDraft, groupId: string, currency: string): { input: CreateExpenseInput } | { error: string } {
  if (!draft.description.trim()) return { error: 'Say what it was for' };
  const amount = parseMoney(draft.amountText, currency);
  if (!amount) return { error: 'Enter an amount' };
  if (!draft.participants.length) return { error: 'Pick who shares it' };
  const base = { groupId, description: draft.description.trim(), amount, paidBy: draft.paidBy, splitType: draft.splitType };
  if (draft.splitType === 'equal') return { input: { ...base, participants: draft.participants } };

  const shares = draftShares(draft, currency);
  if (Object.values(shares).some((s) => s === null)) return { error: 'Each share must be an amount' };
  const total = Object.values(shares).reduce<number>((n, s) => n + (s ?? 0), 0);
  if (total !== amount) return { error: 'The shares must add up to the total' };
  return { input: { ...base, participants: draft.participants.map((user) => ({ user, owed: shares[user] as number })) } };
}

/** "You" for the viewer, otherwise the person's name. */
export const ledgerName = (person: { _id: string; name: string }, me: string): string => (person._id === me ? 'You' : person.name);

/** A member's balance in words: "is owed €12.00", "owes €4.50", "settled up". */
export function balanceText(net: number, currency: string): { text: string; tone: LedgerTone } {
  if (net === 0) return { text: 'settled up', tone: 'square' };
  return { text: `${net > 0 ? 'is owed' : 'owes'} ${formatMoney(Math.abs(net), currency)}`, tone: net > 0 ? 'owed' : 'owes' };
}

/** What one expense means for the viewer: "you lent €6.00", "you borrowed €3.00", "not involved". */
export function effectText(effect: number, currency: string): { text: string; tone: LedgerTone } {
  if (effect === 0) return { text: 'not involved', tone: 'square' };
  return { text: `${effect > 0 ? 'you lent' : 'you borrowed'} ${formatMoney(Math.abs(effect), currency)}`, tone: effect > 0 ? 'owed' : 'owes' };
}
