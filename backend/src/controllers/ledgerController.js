const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const { splitEqual, checkExactSplit, netBalances, simplifyDebts } = require('../utils/ledger');
const { memberGroup } = require('../utils/groupAccess');

const USER_FIELDS = 'name email';
const sameId = (a, b) => String(a && a._id ? a._id : a) === String(b && b._id ? b._id : b);

const isMember = (group, userId) => group.users.some((u) => sameId(u, userId));
const isAdmin = (group, userId) => group.admins.some((a) => sameId(a, userId));
const live = (group) => ({ group: group._id, voidedAt: null, currency: group.defaultCurrency || 'EUR' });

/** Builds the participants array for a new expense, or returns an error message. */
function buildParticipants(group, { amount, splitType, participants }) {
  if (!Array.isArray(participants) || !participants.length) return { error: 'Choose who shares this expense' };
  const ids = participants.map((p) => (typeof p === 'string' ? p : p.user));
  if (ids.some((id) => !isMember(group, id))) return { error: 'Everyone in the split must be in the group' };
  if (splitType === 'exact') {
    const shares = participants.map((p) => ({ user: p.user, owed: p.owed }));
    const error = checkExactSplit(amount, shares);
    return error ? { error } : { participants: shares };
  }
  return { participants: splitEqual(amount, ids) };
}

const getExpenses = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const expenses = await Expense.find(live(group))
      .sort({ date: -1, createdAt: -1 })
      .populate('paidBy', USER_FIELDS)
      .populate('participants.user', USER_FIELDS);
    res.json({ expenses });
  } catch (error) {
    next(error);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const { description, amount, splitType = 'equal', category, date } = req.body;
    const paidBy = req.body.paidBy || req.userId;
    if (!isMember(group, paidBy)) return res.status(400).json({ error: 'The payer must be in the group' });
    const split = buildParticipants(group, { amount, splitType, participants: req.body.participants });
    if (split.error) return res.status(400).json({ error: split.error });

    const expense = await Expense.create({
      group: group._id,
      description,
      amount,
      currency: group.defaultCurrency || 'EUR',
      paidBy,
      splitType,
      participants: split.participants,
      category,
      date: date || Date.now(),
      createdBy: req.userId,
    });
    await expense.populate([{ path: 'paidBy', select: USER_FIELDS }, { path: 'participants.user', select: USER_FIELDS }]);
    res.status(201).json({ expense });
  } catch (error) {
    next(error);
  }
};

/** Voids (never deletes) an expense: the person who entered it, the payer, or a group admin. */
const voidExpense = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const expense = await Expense.findOne({ _id: req.params.expenseId, group: group._id, voidedAt: null });
    if (!expense) return res.status(404).json({ error: 'Expense not found' });
    const allowed = [expense.createdBy, expense.paidBy].some((u) => sameId(u, req.userId)) || isAdmin(group, req.userId);
    if (!allowed) return res.status(403).json({ error: 'Only the payer, whoever added it, or a group admin can remove this' });
    expense.voidedAt = new Date();
    expense.voidedBy = req.userId;
    await expense.save();
    res.json({ message: 'Expense removed' });
  } catch (error) {
    next(error);
  }
};

const getSettlements = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const settlements = await Settlement.find(live(group))
      .sort({ date: -1, createdAt: -1 })
      .populate('from', USER_FIELDS)
      .populate('to', USER_FIELDS);
    res.json({ settlements });
  } catch (error) {
    next(error);
  }
};

/** Records a payment. Only the payer, the receiver or a group admin can record it. */
const createSettlement = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const { to, amount, method, date } = req.body;
    const from = req.body.from || req.userId;
    if (!isMember(group, from) || !isMember(group, to)) return res.status(400).json({ error: 'Both people must be in the group' });
    if (sameId(from, to)) return res.status(400).json({ error: 'A payment needs two different people' });
    if (!sameId(from, req.userId) && !sameId(to, req.userId) && !isAdmin(group, req.userId)) {
      return res.status(403).json({ error: 'Only the people paying or being paid can record this' });
    }
    const settlement = await Settlement.create({
      group: group._id,
      from,
      to,
      amount,
      currency: group.defaultCurrency || 'EUR',
      method,
      date: date || Date.now(),
      createdBy: req.userId,
    });
    await settlement.populate([{ path: 'from', select: USER_FIELDS }, { path: 'to', select: USER_FIELDS }]);
    res.status(201).json({ settlement });
  } catch (error) {
    next(error);
  }
};

/** Each member's net position and the simplified transfers that would square everyone up. */
const getBalances = async (req, res, next) => {
  try {
    const group = await memberGroup(req, res);
    if (!group) return;
    const [expenses, settlements] = await Promise.all([
      Expense.find(live(group)).select('paidBy amount participants').lean(),
      Settlement.find(live(group)).select('from to amount').lean(),
    ]);
    const net = netBalances(expenses, settlements);
    const userById = new Map(group.users.map((u) => [String(u._id), { _id: String(u._id), name: u.name, email: u.email }]));
    const person = (id) => userById.get(id) || { _id: id, name: 'Former member' };
    const ids = new Set([...userById.keys(), ...net.keys()]);
    const totalSpent = expenses.reduce((n, e) => n + e.amount, 0);

    res.json({
      currency: group.defaultCurrency || 'EUR',
      totalSpent,
      balances: [...ids].map((id) => ({ user: person(id), net: net.get(id) || 0 })).sort((a, b) => b.net - a.net),
      transfers: simplifyDebts(net).map((t) => ({ from: person(t.from), to: person(t.to), amount: t.amount })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getExpenses, createExpense, voidExpense, getSettlements, createSettlement, getBalances };
