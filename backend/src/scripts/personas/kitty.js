// Shared costs for the groups that would really use a kitty: the housemates' bills and
// shopping, and the Weekenders' cottage trip. Amounts are cents; `among` defaults to everyone.
const Expense = require('../../models/Expense');
const Settlement = require('../../models/Settlement');
const { splitEqual } = require('../../utils/ledger');
const { dayAt } = require('./helpers');

const KITTIES = {
  elm: {
    expenses: [
      { description: 'Energy bill (November)', amount: 14200, paidBy: 'tom', daysAgo: 24, category: 'Bills' },
      { description: 'Broadband (November)', amount: 4500, paidBy: 'leo', daysAgo: 20, category: 'Bills' },
      { description: 'Big supermarket shop', amount: 6835, paidBy: 'ana', daysAgo: 12, category: 'Groceries' },
      { description: 'Cleaning supplies', amount: 2390, paidBy: 'nadia', daysAgo: 9, category: 'Household' },
      { description: 'Pizza night', amount: 5600, paidBy: 'owen', daysAgo: 6, among: ['owen', 'leo', 'ana', 'tom'], category: 'Food' },
      { description: 'Energy bill (December)', amount: 15800, paidBy: 'tom', daysAgo: 2, category: 'Bills' },
    ],
    settlements: [
      { from: 'leo', to: 'tom', amount: 2840, daysAgo: 18, method: 'Tikkie' },
      { from: 'nadia', to: 'tom', amount: 2840, daysAgo: 15, method: 'Bank transfer' },
    ],
  },
  weekenders: {
    expenses: [
      { description: 'Cottage deposit', amount: 32000, paidBy: 'kate', daysAgo: 21, among: ['kate', 'leo', 'ana', 'sofia'], category: 'Accommodation' },
      { description: 'Train tickets (group saver)', amount: 18400, paidBy: 'sofia', daysAgo: 5, among: ['kate', 'leo', 'ana', 'sofia'], category: 'Travel' },
      { description: 'Saturday dinner shop', amount: 10000, paidBy: 'ana', daysAgo: 1, exact: { kate: 3000, leo: 2500, ana: 2500, sofia: 2000 }, category: 'Food' },
    ],
    settlements: [{ from: 'leo', to: 'kate', amount: 8000, daysAgo: 10, method: 'Bank transfer' }],
  },
};

/** Participants as `{ key, owed }`: an exact split as given, otherwise equal over `among` (or every member). */
function shares(expense, memberKeys) {
  if (expense.exact) return Object.entries(expense.exact).map(([key, owed]) => ({ key, owed }));
  return splitEqual(expense.amount, expense.among || memberKeys).map(({ user, owed }) => ({ key: user, owed }));
}

async function seedKitty(group, memberKeys, people, kitty, now) {
  const id = (key) => people[key]._id;
  const base = { group: group._id, currency: group.defaultCurrency || 'EUR' };
  await Expense.insertMany(
    kitty.expenses.map((e) => ({
      ...base,
      description: e.description,
      amount: e.amount,
      category: e.category,
      paidBy: id(e.paidBy),
      createdBy: id(e.paidBy),
      splitType: e.exact ? 'exact' : 'equal',
      participants: shares(e, memberKeys).map(({ key, owed }) => ({ user: id(key), owed })),
      date: dayAt(now, -e.daysAgo, 19),
    }))
  );
  await Settlement.insertMany(
    kitty.settlements.map((s) => ({ ...base, from: id(s.from), to: id(s.to), amount: s.amount, method: s.method, createdBy: id(s.from), date: dayAt(now, -s.daysAgo, 12) }))
  );
}

module.exports = { KITTIES, shares, seedKitty };
