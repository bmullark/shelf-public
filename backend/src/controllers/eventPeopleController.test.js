jest.mock('../models/List', () => ({ findById: jest.fn(), create: jest.fn(), updateMany: jest.fn() }));
jest.mock('../models/Task', () => ({ find: jest.fn(), create: jest.fn() }));
jest.mock('../models/User', () => ({ find: jest.fn(), findById: jest.fn(), updateMany: jest.fn(), updateOne: jest.fn() }));
jest.mock('../models/Group', () => ({ findById: jest.fn() }));
jest.mock('../models/Notification', () => ({ updateMany: jest.fn() }));
jest.mock('../utils/notificationService', () => ({ sendListSharedNotification: jest.fn().mockResolvedValue({}) }));

const List = require('../models/List');
const Task = require('../models/Task');
const User = require('../models/User');
const Group = require('../models/Group');
const Notification = require('../models/Notification');
const { sendListSharedNotification } = require('../utils/notificationService');
const { addPeople, removePerson, setAdmin, respond } = require('./eventPeopleController');

const ME = 'me';
const FRIEND = 'friend';
const event = (overrides = {}) => {
  const e = {
    _id: 'dinner', name: 'Declan’s dinner', type: 'event', color: 2, owner: ME, members: [FRIEND], admins: [], attendance: [], archivedAt: null,
    save: jest.fn().mockResolvedValue(undefined),
    populate: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  e.isAdmin = (u) => String(u) === String(e.owner) || e.admins.map(String).includes(String(u));
  e.hasAccess = (u) => String(u) === String(e.owner) || e.members.map(String).includes(String(u));
  return e;
};
const call = async (handler, { params = { id: 'dinner' }, body = {}, user = ME } = {}) => {
  const req = { params, body, user: { _id: user } };
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler(req, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};
const mockSharedLinks = (ids) => Task.find.mockReturnValue({ select: () => Promise.resolve(ids.map((subList) => ({ subList }))) });

beforeEach(() => {
  jest.clearAllMocks();
  mockSharedLinks([]);
});

describe('addPeople', () => {
  it('needs an admin', async () => {
    List.findById.mockResolvedValue(event());
    expect((await call(addPeople, { user: FRIEND, body: { userIds: ['x'] } })).status).toHaveBeenCalledWith(403);
  });

  it('only works on events', async () => {
    List.findById.mockResolvedValue(event({ type: 'shopping' }));
    expect((await call(addPeople, { body: { userIds: ['x'] } })).status).toHaveBeenCalledWith(400);
  });

  it('invites a whole group, skipping people already on the event, and shares the event’s lists', async () => {
    const e = event();
    List.findById.mockResolvedValue(e);
    Group.findById.mockResolvedValue({ users: [ME, FRIEND, 'aoife', 'sam'] });
    User.find.mockReturnValue({ select: () => Promise.resolve([{ _id: 'aoife' }, { _id: 'sam' }]) });
    User.findById.mockReturnValue({ select: () => Promise.resolve({ name: 'Me' }) });
    mockSharedLinks(['shopping1']);

    const res = await call(addPeople, { body: { groupId: 'g1' } });

    expect(User.find).toHaveBeenCalledWith({ _id: { $in: ['aoife', 'sam'] } });
    expect(e.members).toEqual([FRIEND, 'aoife', 'sam']);
    expect(e.attendance.map((a) => [a.user, a.status])).toEqual([['aoife', 'invited'], ['sam', 'invited']]);
    expect(List.updateMany).toHaveBeenCalledWith({ _id: { $in: ['dinner', 'shopping1'] } }, { $addToSet: { members: { $each: ['aoife', 'sam'] } } });
    expect(sendListSharedNotification).toHaveBeenCalledTimes(2);
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ added: 2 }));
  });
});

describe('removePerson', () => {
  it('lets someone leave, taking them off shared lists', async () => {
    const e = event({ attendance: [{ user: FRIEND, status: 'going' }] });
    List.findById.mockResolvedValue(e);
    mockSharedLinks(['shopping1']);
    await call(removePerson, { user: FRIEND, params: { id: 'dinner', userId: FRIEND } });
    expect(e.members).toEqual([]);
    expect(e.attendance).toEqual([]);
    expect(List.updateMany).toHaveBeenCalledWith(
      { _id: { $in: ['dinner', 'shopping1'] }, owner: { $ne: FRIEND } },
      { $pull: { members: FRIEND, admins: FRIEND } }
    );
  });

  it('never removes the organiser', async () => {
    List.findById.mockResolvedValue(event());
    expect((await call(removePerson, { params: { id: 'dinner', userId: ME } })).status).toHaveBeenCalledWith(400);
  });
});

describe('setAdmin', () => {
  it('makes a person an admin and back', async () => {
    const e = event();
    List.findById.mockResolvedValue(e);
    await call(setAdmin, { params: { id: 'dinner', userId: FRIEND }, body: { admin: true } });
    expect(e.admins).toEqual([FRIEND]);
    await call(setAdmin, { params: { id: 'dinner', userId: FRIEND }, body: { admin: false } });
    expect(e.admins).toEqual([]);
  });
});

describe('respond', () => {
  it('records going and settles the pending invitation', async () => {
    const e = event({ attendance: [{ user: FRIEND, status: 'invited' }] });
    List.findById.mockResolvedValue(e);
    await call(respond, { user: FRIEND, body: { status: 'going' } });
    expect(e.attendance[0].status).toBe('going');
    expect(e.members).toEqual([FRIEND]);
    expect(Notification.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ recipient: FRIEND, 'invitation.listId': 'dinner' }),
      { $set: expect.objectContaining({ 'invitation.status': 'accepted' }) }
    );
  });

  it('declining stops updates but keeps the answer for the organisers', async () => {
    const e = event({ attendance: [{ user: FRIEND, status: 'invited' }] });
    List.findById.mockResolvedValue(e);
    const res = await call(respond, { user: FRIEND, body: { status: 'declined' } });
    expect(e.members).toEqual([]);
    expect(e.attendance[0].status).toBe('declined');
    expect(res.json).toHaveBeenCalledWith({ list: null, left: true });
  });
});
