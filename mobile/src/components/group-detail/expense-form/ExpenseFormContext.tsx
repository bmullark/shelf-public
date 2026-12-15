import React, { createContext, useContext, useMemo, useReducer, useState } from 'react';
import {
  draftShares,
  expenseReducer,
  membersOf,
  newExpenseDraft,
  toExpenseInput,
  useCreateExpenseMutation,
  type ExpenseDraft,
  type ExpenseDraftAction,
  type Group,
  type LedgerPerson,
} from '@indy-kitty/shared';

export interface ExpenseFormValue {
  draft: ExpenseDraft;
  dispatch: React.Dispatch<ExpenseDraftAction>;
  people: LedgerPerson[];
  me: string;
  currency: string;
  /** Each participant's share in minor units as the form stands (null = unreadable). */
  shares: Record<string, number | null>;
  error: string | null;
  isSaving: boolean;
  /** Validates and saves; resolves true once the expense is stored. */
  save: () => Promise<boolean>;
}

const ExpenseFormContext = createContext<ExpenseFormValue | null>(null);

interface ProviderProps {
  group: Group;
  me: string;
  children: React.ReactNode;
}

/** The add-expense draft (useReducer, shared with web via `expenseReducer`), consumed through `useExpenseForm()`. */
export const ExpenseFormProvider: React.FC<ProviderProps> = ({ group, me, children }) => {
  const people = useMemo(() => membersOf(group), [group]);
  const currency = group.defaultCurrency ?? 'EUR';
  const [draft, dispatch] = useReducer(expenseReducer, undefined, () => newExpenseDraft(me, people.map((p) => p._id)));
  const [error, setError] = useState<string | null>(null);
  const [createExpense, { isLoading: isSaving }] = useCreateExpenseMutation();
  const shares = useMemo(() => draftShares(draft, currency), [draft, currency]);

  const save = async () => {
    const result = toExpenseInput(draft, group._id, currency);
    if ('error' in result) {
      setError(result.error);
      return false;
    }
    try {
      await createExpense(result.input).unwrap();
      return true;
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not save the expense');
      return false;
    }
  };

  return (
    <ExpenseFormContext.Provider value={{ draft, dispatch, people, me, currency, shares, error, isSaving, save }}>
      {children}
    </ExpenseFormContext.Provider>
  );
};

export const useExpenseForm = (): ExpenseFormValue => {
  const value = useContext(ExpenseFormContext);
  if (!value) throw new Error('useExpenseForm must be used inside ExpenseFormProvider');
  return value;
};
