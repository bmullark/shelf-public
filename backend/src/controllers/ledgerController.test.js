jest.mock('../models/Group', () => ({ findById: jest.fn() }));
jest.mock('../models/Expense', () => ({ find: jest.fn(), findOne: jest.fn(), create: jest.fn() }));
jest.mock('../models/Settlement', () => ({ find: jest.fn(), create: jest.fn() }));

const Group = require('../models/Group');
const Expense = require('../models/Expense');
const Settlement = require('../models/Settlement');
const ledger = require('./ledgerController');

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};
const people = ['leo', 'ana', 'tom'].map((name) => ({ _id: name, name, email: `${name}@example.com` }));
const house = (extra = {}) => ({ _id: 'elm', users: people, admins: ['leo'], defaultCurrency: 'EUR', ...extra });
const withGroup = (group) => Group.findById.mockReturnValue({ populate: jest.fn().mockResolvedValue(group) });
const lean = (value) => ({ select: () => ({ lean: () => Promise.resolve(value) }) });
const doc = (fields) => ({ ...fields, populate: jest.fn().mockResolvedValue() });
const call = async (handler, req) => {
  const r = res();
  await handler({ params: { id: 'elm' }, body: {}, ...req }, r, (e) => { throw e; });
  return r;
};

beforeEach(() => jest.clearAllMocks());

describe('ledger access', () => {
  it('turns away people outside the group', async () => {
    withGroup(house());
    const r = await call(ledger.getBalances, { userId: 'stranger' });
    expect(r.status).toHaveBeenCalledWith(403);
  });

  it('404s for a missing group', async () => {
    withGroup(null);
    const r = await call(ledger.getExpenses, { userId: 'leo' });
    expect(r.status).toHaveBeenCalledWith(404);
  });
});

describe('createExpense', () => {
  beforeEach(() => withGroup(house()));

  it('splits equally in the group currency, payer defaulting to the caller', async () => {
    Expense.create.mockImplementation(async (fields) => doc(fields));
    const r = await call(ledger.createExpense, { userId: 'ana', body: { description: 'Energy', amount: 1000, participants: ['leo', 'ana', 'tom'] } });
    const saved = Expense.create.mock.calls[0][0];
    expect(saved).toMatchObject({ paidBy: 'ana', currency: 'EUR', splitType: 'equal', createdBy: 'ana' });
    expect(saved.participants.reduce((n, p) => n + p.owed, 0)).toBe(1000);
    expect(r.status).toHaveBeenCalledWith(201);
  });

  it('rejects people outside the group and exact splits that do not add up', async () => {
    let r = await call(ledger.createExpense, { userId: 'ana', body: { description: 'x', amount: 100, participants: ['ana', 'stranger'] } });
    expect(r.status).toHaveBeenCalledWith(400);
    r = await call(ledger.createExpense, {
      userId: 'ana',
      body: { description: 'x', amount: 100, splitType: 'exact', participants: [{ user: 'ana', owed: 40 }, { user: 'leo', owed: 50 }] },
    });
    expect(r.json.mock.calls[0][0].error).toMatch(/add up/);
    expect(Expense.create).not.toHaveBeenCalled();
  });
});

describe('voidExpense', () => {
  const expense = () => ({ createdBy: 'ana', paidBy: 'ana', voidedAt: null, save: jest.fn().mockResolvedValue() });

  it('lets an admin void someone else’s expense, keeping the record', async () => {
    withGroup(house());
    const e = expense();
    Expense.findOne.mockResolvedValue(e);
    await call(ledger.voidExpense, { userId: 'leo', params: { id: 'elm', expenseId: 'e1' } });
    expect(e.voidedAt).toBeInstanceOf(Date);
    expect(e.voidedBy).toBe('leo');
  });

  it('refuses other members', async () => {
    withGroup(house());
    const e = expense();
    Expense.findOne.mockResolvedValue(e);
    const r = await call(ledger.voidExpense, { userId: 'tom', params: { id: 'elm', expenseId: 'e1' } });
    expect(r.status).toHaveBeenCalledWith(403);
    expect(e.save).not.toHaveBeenCalled();
  });
});

describe('createSettlement', () => {
  beforeEach(() => withGroup(house()));

  it('records the caller paying someone', async () => {
    Settlement.create.mockImplementation(async (fields) => doc(fields));
    const r = await call(ledger.createSettlement, { userId: 'tom', body: { to: 'leo', amount: 4000 } });
    expect(Settlement.create.mock.calls[0][0]).toMatchObject({ from: 'tom', to: 'leo', amount: 4000, currency: 'EUR' });
    expect(r.status).toHaveBeenCalledWith(201);
  });

  it('refuses self-payments and bystanders recording other people’s payments', async () => {
    let r = await call(ledger.createSettlement, { userId: 'tom', body: { to: 'tom', amount: 10 } });
    expect(r.status).toHaveBeenCalledWith(400);
    r = await call(ledger.createSettlement, { userId: 'ana', body: { from: 'tom', to: 'leo', amount: 10 } });
    expect(r.status).toHaveBeenCalledWith(403);
    expect(Settlement.create).not.toHaveBeenCalled();
  });
});

describe('getBalances', () => {
  it('returns every member’s net position and the transfers to square up', async () => {
    withGroup(house());
    Expense.find.mockReturnValue(lean([{ paidBy: 'leo', amount: 900, participants: [{ user: 'leo', owed: 300 }, { user: 'ana', owed: 300 }, { user: 'tom', owed: 300 }] }]));
    Settlement.find.mockReturnValue(lean([{ from: 'ana', to: 'leo', amount: 300 }]));
    const r = await call(ledger.getBalances, { userId: 'tom' });
    const body = r.json.mock.calls[0][0];
    expect(Expense.find).toHaveBeenCalledWith({ group: 'elm', voidedAt: null, currency: 'EUR' });
    expect(body.totalSpent).toBe(900);
    expect(body.balances.map((b) => [b.user.name, b.net])).toEqual([['leo', 300], ['ana', 0], ['tom', -300]]);
    expect(body.transfers).toEqual([{ from: expect.objectContaining({ name: 'tom' }), to: expect.objectContaining({ name: 'leo' }), amount: 300 }]);
  });
});
