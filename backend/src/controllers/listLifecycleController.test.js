jest.mock('../models/List', () => ({ findById: jest.fn(), find: jest.fn(), deleteMany: jest.fn(), updateMany: jest.fn() }));
jest.mock('../models/Task', () => ({ deleteMany: jest.fn() }));
jest.mock('../models/User', () => ({ updateMany: jest.fn() }));
jest.mock('../models/Note', () => ({ deleteMany: jest.fn() }));

const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const Note = require('../models/Note');
const { deleteList, archiveList } = require('./listLifecycleController');

const ME = 'me';
const event = (overrides = {}) => ({
  _id: 'dinner',
  owner: ME,
  isDefault: false,
  archivedAt: null,
  save: jest.fn().mockResolvedValue(undefined),
  deleteOne: jest.fn().mockResolvedValue(undefined),
  ...overrides,
});
const call = async (handler, body = {}, user = ME) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler({ params: { id: 'dinner' }, body, user: { _id: user } }, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  List.find.mockReturnValue({ select: () => Promise.resolve([{ _id: 'shop' }, { _id: 'guests' }]) });
});

describe('deleteList', () => {
  it('deletes the lists created inside an event, and their items, with it', async () => {
    const e = event();
    List.findById.mockResolvedValue(e);
    await call(deleteList);
    const ids = ['dinner', 'shop', 'guests'];
    expect(List.find).toHaveBeenCalledWith({ parentList: 'dinner' });
    expect(Task.deleteMany).toHaveBeenCalledWith({ list: { $in: ids } });
    expect(Note.deleteMany).toHaveBeenCalledWith({ list: { $in: ids } });
    expect(User.updateMany).toHaveBeenCalledWith(expect.anything(), { $pull: { lists: { $in: ids }, pinnedLists: { $in: ids } } });
    expect(List.deleteMany).toHaveBeenCalledWith({ _id: { $in: ['shop', 'guests'] } });
    expect(e.deleteOne).toHaveBeenCalled();
  });

  it('only the owner can delete', async () => {
    List.findById.mockResolvedValue(event());
    expect((await call(deleteList, {}, 'someone')).status).toHaveBeenCalledWith(403);
    expect(Task.deleteMany).not.toHaveBeenCalled();
  });
});

describe('archiveList', () => {
  it('archives and restores the lists inside an event with it', async () => {
    const e = event();
    List.findById.mockResolvedValue(e);
    await call(archiveList);
    expect(e.archivedAt).toBeInstanceOf(Date);
    expect(List.updateMany).toHaveBeenCalledWith({ parentList: 'dinner' }, { archivedAt: e.archivedAt });

    await call(archiveList, { archived: false });
    expect(List.updateMany).toHaveBeenLastCalledWith({ parentList: 'dinner' }, { archivedAt: null });
  });
});
