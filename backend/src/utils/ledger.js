/**
 * Group cost-splitting maths (docs/features/invitations.md, Track B).
 * Money is integer minor units (cents) throughout; balances are always derived
 * from the expense + settlement ledger, never stored.
 */

const idOf = (ref) => String(ref && ref._id ? ref._id : ref);

/** Equal split of `amount` over `userIds`; the remainder cents go to the lowest ids, so the result is deterministic. */
function splitEqual(amount, userIds) {
  const ids = [...new Set(userIds.map(idOf))];
  if (!ids.length) throw new Error('An expense needs at least one participant');
  const base = Math.floor(amount / ids.length);
  const remainder = amount - base * ids.length;
  const extra = new Set([...ids].sort().slice(0, remainder));
  return ids.map((user) => ({ user, owed: base + (extra.has(user) ? 1 : 0) }));
}

/** Validates an `exact` split: whole, non-negative cents that sum to the total. */
function checkExactSplit(amount, participants) {
  if (!participants.length) return 'An expense needs at least one participant';
  if (participants.some((p) => !Number.isInteger(p.owed) || p.owed < 0)) return 'Each share must be a whole, non-negative amount';
  const ids = participants.map((p) => idOf(p.user));
  if (new Set(ids).size !== ids.length) return 'A person can only appear once in a split';
  const sum = participants.reduce((n, p) => n + p.owed, 0);
  if (sum !== amount) return `Shares add up to ${sum}, not ${amount}`;
  return null;
}

/** Net position per user: positive = is owed money, negative = owes. */
function netBalances(expenses, settlements) {
  const net = new Map();
  const add = (user, cents) => net.set(idOf(user), (net.get(idOf(user)) || 0) + cents);
  for (const e of expenses) {
    add(e.paidBy, e.amount);
    for (const p of e.participants) add(p.user, -p.owed);
  }
  for (const s of settlements) {
    add(s.from, s.amount);
    add(s.to, -s.amount);
  }
  return net;
}

/** Fewest-ish transfers that clear every balance: repeatedly pay the largest creditor from the largest debtor. */
function simplifyDebts(net) {
  const byAmount = (a, b) => b.amount - a.amount || a.user.localeCompare(b.user);
  const creditors = [];
  const debtors = [];
  for (const [user, amount] of net) {
    if (amount > 0) creditors.push({ user, amount });
    else if (amount < 0) debtors.push({ user, amount: -amount });
  }
  const transfers = [];
  while (creditors.length && debtors.length) {
    creditors.sort(byAmount);
    debtors.sort(byAmount);
    const amount = Math.min(creditors[0].amount, debtors[0].amount);
    transfers.push({ from: debtors[0].user, to: creditors[0].user, amount });
    creditors[0].amount -= amount;
    debtors[0].amount -= amount;
    if (!creditors[0].amount) creditors.shift();
    if (!debtors[0].amount) debtors.shift();
  }
  return transfers;
}

module.exports = { splitEqual, checkExactSplit, netBalances, simplifyDebts };
