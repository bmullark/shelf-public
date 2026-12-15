jest.mock('../models/CircleShare', () => ({ findOne: jest.fn(), findById: jest.fn(), create: jest.fn(), find: jest.fn() }));
jest.mock('../models/CircleFollow', () => ({ findById: jest.fn(), deleteMany: jest.fn(), find: jest.fn() }));
jest.mock('../models/Group', () => ({ findById: jest.fn() }));
jest.mock('../models/List', () => ({ findById: jest.fn() }));
jest.mock('../utils/circleCelebrations', () => ({ momentsFor: jest.fn().mockResolvedValue([]) }));
jest.mock('../models/User', () => ({ findById: jest.fn() }));
jest.mock('../models/Encouragement', () => ({ find: jest.fn() }));
jest.mock('../models/Notification', () => ({ updateMany: jest.fn() }));
jest.mock('../utils/circleService', () => ({
  syncFollowsForShare: jest.fn(), syncFollowsForViewer: jest.fn(), projectFor: jest.fn(), PERSON_FIELDS: 'name image_url',
  subjectOf: (share) => share.subject || 'daily_plan',
}));

const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const Group = require('../models/Group');
const List = require('../models/List');
const User = require('../models/User');
const Encouragement = require('../models/Encouragement');
const { syncFollowsForShare, projectFor } = require('../utils/circleService');
const { createShare, updateShare, deleteShare, setFollowStatus, getPersonDay } = require('./circleController');

const me = { _id: 'me', name: 'Sam', contacts: ['alex'], circlePreferences: { timezone: 'UTC' } };
const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });

const call = async (handler, req) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler({ params: {}, query: {}, body: {}, user: me, ...req }, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};

beforeEach(() => {
  jest.clearAllMocks();
  CircleShare.findOne.mockResolvedValue(null);
  CircleShare.create.mockImplementation(async (doc) => ({ _id: 's1', ...doc }));
});

describe('createShare', () => {
  it('shares my day with a contact at progress detail and invites them', async () => {
    const res = await call(createShare, { body: { audience: { user: 'alex' } } });
    expect(CircleShare.create).toHaveBeenCalledWith(expect.objectContaining({ owner: 'me', subject: 'daily_plan', audience: { group: null, user: 'alex' }, detail: 'progress' }));
    expect(syncFollowsForShare).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('refuses someone who is not a contact', async () => {
    const res = await call(createShare, { body: { audience: { user: 'stranger' } } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(CircleShare.create).not.toHaveBeenCalled();
  });

  it('refuses a group I am not in, and needs exactly one audience', async () => {
    Group.findById.mockReturnValue(selectable({ users: ['other'] }));
    expect((await call(createShare, { body: { audience: { group: 'g1' } } })).status).toHaveBeenCalledWith(404);
    expect((await call(createShare, { body: { audience: { group: 'g1', user: 'alex' } } })).status).toHaveBeenCalledWith(400);
  });

  it('updates the detail of an existing share rather than duplicating it', async () => {
    const existing = { _id: 's1', detail: 'progress', save: jest.fn() };
    CircleShare.findOne.mockResolvedValue(existing);
    const res = await call(createShare, { body: { audience: { user: 'alex' }, detail: 'titles' } });
    expect(existing.detail).toBe('titles');
    expect(CircleShare.create).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });
});

describe('createShare: weeks and lists', () => {
  it('shares my week with celebrations on', async () => {
    await call(createShare, { body: { audience: { user: 'alex' }, subject: 'weekly_intentions', celebrate: true } });
    expect(CircleShare.create).toHaveBeenCalledWith(expect.objectContaining({ subject: 'weekly_intentions', list: null, celebrate: true }));
  });

  it('shares a list I can open, and needs the list named', async () => {
    List.findById.mockReturnValue(selectable({ hasAccess: (id) => id === 'me' }));
    const res = await call(createShare, { body: { audience: { user: 'alex' }, subject: 'list', list: 'l1' } });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(CircleShare.findOne).toHaveBeenCalledWith(expect.objectContaining({ subject: 'list', list: 'l1' }));
    expect((await call(createShare, { body: { audience: { user: 'alex' }, subject: 'list' } })).status).toHaveBeenCalledWith(400);
  });

  it('refuses a list I can’t open', async () => {
    List.findById.mockReturnValue(selectable({ hasAccess: () => false }));
    const res = await call(createShare, { body: { audience: { user: 'alex' }, subject: 'list', list: 'l1' } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(CircleShare.create).not.toHaveBeenCalled();
  });
});

describe('updateShare / deleteShare', () => {
  it('turns celebrations on for my own share', async () => {
    const share = { owner: 'me', celebrate: false, save: jest.fn() };
    CircleShare.findById.mockResolvedValue(share);
    await call(updateShare, { params: { id: 's1' }, body: { celebrate: true } });
    expect(share.celebrate).toBe(true);
    expect(share.save).toHaveBeenCalled();
  });

  it('only lets the owner change or stop a share', async () => {
    CircleShare.findById.mockResolvedValue({ owner: 'someone' });
    expect((await call(updateShare, { params: { id: 's1' }, body: { detail: 'titles' } })).status).toHaveBeenCalledWith(404);
    expect((await call(deleteShare, { params: { id: 's1' } })).status).toHaveBeenCalledWith(404);
  });

  it('pauses, and stopping removes every follow', async () => {
    const share = { _id: 's1', owner: 'me', save: jest.fn(), deleteOne: jest.fn() };
    CircleShare.findById.mockResolvedValue(share);
    await call(updateShare, { params: { id: 's1' }, body: { pausedUntil: '2026-12-20T00:00:00Z' } });
    expect(share.pausedUntil).toBe('2026-12-20T00:00:00Z');
    await call(deleteShare, { params: { id: 's1' } });
    expect(CircleFollow.deleteMany).toHaveBeenCalledWith({ share: 's1' });
    expect(share.deleteOne).toHaveBeenCalled();
  });
});

describe('setFollowStatus', () => {
  it('accepts my own invitation and refuses someone else’s', async () => {
    const follow = { follower: 'me', status: 'pending', save: jest.fn() };
    CircleFollow.findById.mockResolvedValue(follow);
    await call(setFollowStatus, { params: { id: 'f1', action: 'accept' } });
    expect(follow.status).toBe('following');
    expect(require('../models/Notification').updateMany).toHaveBeenCalled();

    CircleFollow.findById.mockResolvedValue({ follower: 'other' });
    expect((await call(setFollowStatus, { params: { id: 'f1', action: 'mute' } })).status).toHaveBeenCalledWith(404);
  });
});

describe('getPersonDay', () => {
  it('404s when nothing is shared with me', async () => {
    projectFor.mockResolvedValue(null);
    const res = await call(getPersonDay, { params: { userId: 'alex' }, query: { date: '2026-12-13' } });
    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns the projection with my cheers and whether I nudged today', async () => {
    projectFor.mockResolvedValue({ detail: 'progress', progress: { done: 1, inProgress: 0, total: 3 }, items: [] });
    User.findById.mockReturnValue(selectable({ _id: 'alex', name: 'Alex' }));
    Encouragement.find.mockReturnValue(selectable([{ kind: 'cheer', targetKey: 'date:2026-12-13', emoji: '🔥' }, { kind: 'nudge' }]));
    const res = await call(getPersonDay, { params: { userId: 'alex' }, query: { date: '2026-12-13' } });
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
      date: '2026-12-13',
      progress: { done: 1, inProgress: 0, total: 3 },
      myCheers: [{ targetKey: 'date:2026-12-13', emoji: '🔥' }],
      nudgedToday: true,
    }));
  });
});
