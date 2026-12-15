import { evenShares, formatMoney, parseMoney, toAmountText, type Expense, type Group, type Settlement, balanceText, canVoid, draftShares, effectText, expenseReducer, isGroupAdmin, ledgerFeed, ledgerName, membersOf, myEffect, newExpenseDraft, toExpenseInput } from '@indy-kitty/shared';

const person = (id: string) => ({ _id: id, name: id });
const group = { _id: 'g', users: ['leo', 'ana', 'tom'].map(person), admins: ['leo'], owner: 'leo' } as unknown as Group;
const expense = (fields: Partial<Expense>): Expense =>
  ({ _id: 'e', description: 'Energy', amount: 900, currency: 'EUR', paidBy: person('leo'), createdBy: 'leo', splitType: 'equal', date: '2026-12-01', participants: ['leo', 'ana', 'tom'].map((id) => ({ user: person(id), owed: 300 })), ...fields }) as Expense;

describe('money helpers', () => {
  it.each([
    ['12', 1200],
    ['12.5', 1250],
    ['12,50', 1250],
    ['€ 1.234,56', 123456],
    ['1,234.56', 123456],
    ['1.234', 123400],
  ])('reads %s as %i cents', (text, cents) => expect(parseMoney(text)).toBe(cents));

  it('rejects junk and zero', () => {
    expect(parseMoney('abc')).toBeNull();
    expect(parseMoney('0')).toBeNull();
    expect(parseMoney('-5')).toBeNull();
  });

  it('formats and round-trips', () => {
    expect(formatMoney(1234, 'EUR', 'en-GB')).toBe('€12.34');
    expect(toAmountText(4000)).toBe('40.00');
  });

  it('splits like the server: leftover cents to the lowest ids', () => {
    expect(evenShares(1000, ['tom', 'ana', 'leo'])).toEqual({ ana: 334, leo: 333, tom: 333 });
  });
});

describe('group helpers', () => {
  it('reads members and admins', () => {
    expect(membersOf(group).map((p) => p._id)).toEqual(['leo', 'ana', 'tom']);
    expect(isGroupAdmin(group, 'leo')).toBe(true);
    expect(isGroupAdmin(group, 'ana')).toBe(false);
  });

  it('works out what an expense means for me', () => {
    expect(myEffect(expense({}), 'leo')).toBe(600);
    expect(myEffect(expense({}), 'ana')).toBe(-300);
    expect(myEffect(expense({ participants: [] }), 'tom')).toBe(0);
  });

  it('lets the payer, whoever added it or an admin remove an expense', () => {
    const e = expense({ paidBy: person('ana'), createdBy: 'tom' });
    expect(canVoid(e, 'ana', false)).toBe(true);
    expect(canVoid(e, 'tom', false)).toBe(true);
    expect(canVoid(e, 'leo', true)).toBe(true);
    expect(canVoid(e, 'kim', false)).toBe(false);
  });

  it('merges expenses and payments newest first', () => {
    const payment = { _id: 's', date: '2026-12-05', from: person('tom'), to: person('leo'), amount: 300 } as Settlement;
    expect(ledgerFeed([expense({})], [payment]).map((i) => i.kind)).toEqual(['settlement', 'expense']);
  });
});

describe('add-expense form', () => {
  const start = () => newExpenseDraft('ana', ['leo', 'ana', 'tom']);
  const fill = (...actions: Parameters<typeof expenseReducer>[1][]) => actions.reduce(expenseReducer, start());

  it('builds an equal split for everyone ticked', () => {
    const draft = fill({ type: 'set', field: 'description', value: ' Pizza ' }, { type: 'set', field: 'amountText', value: '30' }, { type: 'toggle', userId: 'tom' });
    expect(draftShares(draft, 'EUR')).toEqual({ leo: 1500, ana: 1500 });
    expect(toExpenseInput(draft, 'g', 'EUR')).toEqual({
      input: { groupId: 'g', description: 'Pizza', amount: 3000, paidBy: 'ana', splitType: 'equal', participants: ['leo', 'ana'] },
    });
  });

  it('asks for what is missing', () => {
    expect(toExpenseInput(start(), 'g', 'EUR')).toEqual({ error: 'Say what it was for' });
    expect(toExpenseInput(fill({ type: 'set', field: 'description', value: 'x' }), 'g', 'EUR')).toEqual({ error: 'Enter an amount' });
  });

  it('checks exact shares add up', () => {
    const base = fill({ type: 'set', field: 'description', value: 'Bills' }, { type: 'set', field: 'amountText', value: '10' }, { type: 'splitType', value: 'exact' }, { type: 'toggle', userId: 'tom' });
    const short = [{ type: 'share', userId: 'leo', value: '4' }, { type: 'share', userId: 'ana', value: '5' }] as const;
    expect(toExpenseInput(short.reduce(expenseReducer, base), 'g', 'EUR')).toEqual({ error: 'The shares must add up to the total' });
    const right = expenseReducer(short.reduce(expenseReducer, base), { type: 'share', userId: 'ana', value: '6' });
    expect(toExpenseInput(right, 'g', 'EUR')).toMatchObject({ input: { splitType: 'exact', participants: [{ user: 'leo', owed: 400 }, { user: 'ana', owed: 600 }] } });
  });
});

describe('ledger wording (shared with mobile)', () => {
  it('calls the viewer "You"', () => {
    expect(ledgerName(person('leo'), 'leo')).toBe('You');
    expect(ledgerName(person('ana'), 'leo')).toBe('ana');
  });

  it('words a balance with its tone', () => {
    expect(balanceText(1200, 'EUR')).toEqual({ text: 'is owed €12.00', tone: 'owed' });
    expect(balanceText(-450, 'EUR')).toEqual({ text: 'owes €4.50', tone: 'owes' });
    expect(balanceText(0, 'EUR')).toEqual({ text: 'settled up', tone: 'square' });
  });

  it('words what an expense meant for the viewer', () => {
    expect(effectText(600, 'EUR')).toEqual({ text: 'you lent €6.00', tone: 'owed' });
    expect(effectText(-300, 'EUR')).toEqual({ text: 'you borrowed €3.00', tone: 'owes' });
    expect(effectText(0, 'EUR')).toEqual({ text: 'not involved', tone: 'square' });
  });
});
