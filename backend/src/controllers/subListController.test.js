jest.mock('../models/List', () => ({ findById: jest.fn(), create: jest.fn() }));
jest.mock('../models/Task', () => ({ create: jest.fn() }));
jest.mock('../models/User', () => ({ updateMany: jest.fn() }));

const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const { createSubList } = require('./subListController');

const ME = 'me';
const FRIEND = 'friend';
const parent = (overrides = {}) => {
  const l = { _id: 'dinner', type: 'event', color: 2, owner: ME, members: [FRIEND], admins: [], archivedAt: null, ...overrides };
  l.isAdmin = (u) => String(u) === String(l.owner) || l.admins.map(String).includes(String(u));
  l.hasAccess = (u) => String(u) === String(l.owner) || l.members.map(String).includes(String(u));
  return l;
};
const call = async (body, user = ME) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await createSubList({ params: { id: 'dinner' }, body, user: { _id: user } }, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  List.create.mockImplementation(async (doc) => ({ _id: 'new', ...doc }));
  Task.create.mockResolvedValue({ _id: 'link' });
});

describe('createSubList', () => {
  it('a shared list on an event goes to everyone on it and needs an admin', async () => {
    List.findById.mockResolvedValue(parent());
    expect((await call({ name: 'Shopping' }, FRIEND)).status).toHaveBeenCalledWith(403);

    List.findById.mockResolvedValue(parent());
    const res = await call({ name: ' Shopping ', type: 'shopping' });
    expect(List.create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Shopping', type: 'shopping', owner: ME, members: [FRIEND], parentList: 'dinner' }));
    expect(Task.create).toHaveBeenCalledWith({ title: 'Shopping', list: 'dinner', owner: ME, subList: 'new', isPrivate: false });
    expect(User.updateMany).toHaveBeenCalledWith({ _id: { $in: [ME, FRIEND] } }, { $addToSet: { lists: 'new' } });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('anyone on the event can add a private list only they see', async () => {
    List.findById.mockResolvedValue(parent());
    await call({ name: 'What I’m bringing', isPrivate: true }, FRIEND);
    expect(List.create).toHaveBeenCalledWith(expect.objectContaining({ owner: FRIEND, members: [], admins: [], parentList: 'dinner' }));
    expect(Task.create).toHaveBeenCalledWith(expect.objectContaining({ owner: FRIEND, isPrivate: true }));
  });

  it('works inside any list: members of a project can add shared lists', async () => {
    List.findById.mockResolvedValue(parent({ _id: 'move', type: 'project', owner: FRIEND, members: [ME] }));
    await call({ name: 'Packing', description: 'Kitchen first' });
    expect(List.create).toHaveBeenCalledWith(
      expect.objectContaining({ members: [FRIEND], admins: [], parentList: 'move', description: 'Kitchen first' })
    );
  });

  it('an event inside a list keeps its dates', async () => {
    List.findById.mockResolvedValue(parent({ type: 'project' }));
    await call({ name: 'Moving day', type: 'event', deadline: '2026-12-20T09:00:00.000Z', allDay: false });
    expect(List.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'event', deadline: new Date('2026-12-20T09:00:00.000Z'), endsAt: null, allDay: false })
    );
  });

  it('a deadline (a project) inside a list keeps its due date but never an end', async () => {
    List.findById.mockResolvedValue(parent({ type: 'hobby' }));
    await call({ name: 'Grade exam', type: 'project', deadline: '2026-12-20T16:00:00.000Z', endsAt: '2026-12-21T16:00:00.000Z', allDay: false });
    expect(List.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'project', deadline: new Date('2026-12-20T16:00:00.000Z'), endsAt: null, allDay: false })
    );
  });

  it('rejects an end before the start, and lists you can’t see', async () => {
    List.findById.mockResolvedValue(parent());
    expect((await call({ name: 'x', type: 'event', deadline: '2026-12-20T09:00:00Z', endsAt: '2026-12-19T09:00:00Z' })).status).toHaveBeenCalledWith(400);
    List.findById.mockResolvedValue(parent());
    expect((await call({ name: 'x', isPrivate: true }, 'stranger')).status).toHaveBeenCalledWith(403);
    List.findById.mockResolvedValue(null);
    expect((await call({ name: 'x' })).status).toHaveBeenCalledWith(404);
  });
});
