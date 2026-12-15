jest.mock('../models/Group', () => {
  const Group = jest.fn(function Group(fields) {
    Object.assign(this, fields, { _id: 'g1' });
    this.save = jest.fn().mockResolvedValue(this);
  });
  Group.findById = jest.fn();
  return Group;
});
jest.mock('../models/User', () => ({ findByIdAndUpdate: jest.fn(), updateMany: jest.fn(), findById: jest.fn() }));
jest.mock('../models/List', () => ({}));
jest.mock('../models/Expense', () => ({ exists: jest.fn() }));
jest.mock('../utils/notificationService', () => ({ sendGroupAddedNotification: jest.fn() }));

const Group = require('../models/Group');
const Expense = require('../models/Expense');
const { createGroup, updateGroup } = require('./groupController');

const res = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  return r;
};
const populated = (value) => ({ populate: () => ({ populate: () => ({ populate: () => Promise.resolve(value) }) }) });

beforeEach(() => jest.clearAllMocks());

describe('createGroup', () => {
  it('keeps the chosen type', async () => {
    Group.findById.mockReturnValue(populated({ _id: 'g1' }));
    await createGroup({ userId: 'me', body: { name: 'The Brennans', type: 'family' } }, res(), (e) => { throw e; });
    expect(Group.mock.calls[0][0]).toMatchObject({ name: 'The Brennans', type: 'family', owner: 'me', admins: ['me'] });
  });
});

describe('updateGroup currency', () => {
  const group = () => ({ _id: 'g1', admins: ['me'], owner: 'me', defaultCurrency: 'EUR', save: jest.fn().mockResolvedValue() });

  it('changes the currency while the kitty is empty', async () => {
    const g = group();
    Group.findById.mockReturnValueOnce(Promise.resolve(g)).mockReturnValueOnce(populated(g));
    Expense.exists.mockResolvedValue(null);
    await updateGroup({ userId: 'me', params: { id: 'g1' }, body: { defaultCurrency: 'GBP' } }, res(), (e) => { throw e; });
    expect(g.defaultCurrency).toBe('GBP');
    expect(g.save).toHaveBeenCalled();
  });

  it('refuses once there are expenses', async () => {
    const g = group();
    Group.findById.mockReturnValueOnce(Promise.resolve(g));
    Expense.exists.mockResolvedValue({ _id: 'e1' });
    const r = res();
    await updateGroup({ userId: 'me', params: { id: 'g1' }, body: { defaultCurrency: 'GBP' } }, r, (e) => { throw e; });
    expect(r.status).toHaveBeenCalledWith(409);
    expect(g.save).not.toHaveBeenCalled();
  });
});
