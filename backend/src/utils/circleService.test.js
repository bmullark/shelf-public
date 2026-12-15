jest.mock('../models/CircleShare', () => ({ find: jest.fn() }));
jest.mock('../models/CircleFollow', () => ({ find: jest.fn(), insertMany: jest.fn() }));
jest.mock('../models/Group', () => ({ findById: jest.fn(), find: jest.fn() }));
jest.mock('../models/User', () => ({ find: jest.fn() }));
jest.mock('../models/DailyPlan', () => ({ findOne: jest.fn(), find: jest.fn(), normalizeDate: (d) => d }));
jest.mock('../models/WeeklyPlan', () => ({ findOne: jest.fn(), getWeekStart: () => new Date('2026-12-07T00:00:00Z') }));
jest.mock('../models/List', () => ({ find: jest.fn() }));
jest.mock('../models/Task', () => ({ find: jest.fn() }));
jest.mock('./notificationService', () => ({ createNotification: jest.fn().mockResolvedValue() }));

const CircleFollow = require('../models/CircleFollow');
const Group = require('../models/Group');
const { createNotification } = require('./notificationService');
const DailyPlan = require('../models/DailyPlan');
const WeeklyPlan = require('../models/WeeklyPlan');
const List = require('../models/List');
const Task = require('../models/Task');
const { syncFollowsForShare, viewableShares, projectFor } = require('./circleService');
const { cheerMessage } = require('./circleNotifications');

const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });

beforeEach(() => {
  jest.clearAllMocks();
  CircleFollow.insertMany.mockImplementation(async (docs) => docs.map((d, i) => ({ _id: `f${i}`, ...d })));
});

describe('syncFollowsForShare', () => {
  it('invites group members who have no follow yet, never the owner', async () => {
    Group.findById.mockReturnValue(selectable({ users: ['me', 'alex', 'kim'] }));
    CircleFollow.find.mockReturnValue(selectable([{ follower: 'alex' }]));
    const share = { _id: 's1', owner: 'me', audience: { group: 'g1' } };
    const created = await syncFollowsForShare(share, { _id: 'me', name: 'Sam' });
    expect(created.map((f) => f.follower)).toEqual(['kim']);
    expect(createNotification).toHaveBeenCalledWith(expect.objectContaining({ recipientId: 'kim', type: 'circle_invitation' }));
  });
});

describe('viewableShares', () => {
  it('drops follows for groups the viewer has left', async () => {
    const groupShare = { _id: 's1', audience: { group: 'g1' } };
    const directShare = { _id: 's2', audience: { user: 'v' } };
    CircleFollow.find.mockReturnValue({ populate: jest.fn().mockResolvedValue([
      { status: 'following', share: groupShare },
      { status: 'following', share: directShare },
    ]) });
    Group.find.mockReturnValue(selectable([{ _id: 'g1', users: ['o'] }]));
    expect(await viewableShares('o', 'v')).toEqual([directShare]);
  });
});

describe('projectFor', () => {
  const follows = (...shares) => CircleFollow.find.mockReturnValue({ populate: jest.fn().mockResolvedValue(
    shares.map((share) => ({ status: 'following', share: { audience: { user: 'v' }, ...share } }))
  ) });

  it('returns null when nothing is shared', async () => {
    follows();
    expect(await projectFor('o', 'v', '2026-12-13')).toBeNull();
  });

  it('shows a week and a list without the day when only those are shared', async () => {
    follows({ subject: 'weekly_intentions', detail: 'titles' }, { subject: 'list', list: 'l1', detail: 'progress' });
    const populated = (value) => ({ populate: jest.fn().mockReturnThis(), then: (ok) => Promise.resolve(value).then(ok) });
    WeeklyPlan.findOne.mockReturnValue(populated({ intentions: [{ _id: 'i1', label: 'Gym', targetCount: 2 }] }));
    DailyPlan.find.mockReturnValue({ populate: jest.fn().mockResolvedValue([]) });
    List.find.mockReturnValue(selectable([{ _id: 'l1', name: 'Wedding', hasAccess: () => true }]));
    Task.find.mockReturnValue({ select: () => ({ sort: jest.fn().mockResolvedValue([{ _id: 't1', title: 'Venue', state: 'done', list: 'l1' }]) }) });

    const view = await projectFor('o', 'v', '2026-12-13');
    expect(view.sharesDay).toBe(false);
    expect(view.progress.total).toBe(0);
    expect(view.week).toEqual({ detail: 'titles', weekStart: '2026-12-07', intentions: [{ _id: 'i1', label: 'Gym', done: 0, target: 2, met: false }] });
    expect(view.lists).toEqual([expect.objectContaining({ _id: 'l1', name: 'Wedding', progress: { done: 1, inProgress: 0, total: 1 }, items: [] })]);
    expect(DailyPlan.findOne).not.toHaveBeenCalled();
  });

  it('drops a shared list the owner can no longer open', async () => {
    follows({ subject: 'list', list: 'l1', detail: 'titles' });
    List.find.mockReturnValue(selectable([{ _id: 'l1', name: 'Old', hasAccess: () => false }]));
    expect((await projectFor('o', 'v', '2026-12-13')).lists).toEqual([]);
  });
});

describe('cheerMessage', () => {
  it('bundles names', () => {
    expect(cheerMessage(['Sam'])).toBe('Sam cheered your day');
    expect(cheerMessage(['Sam', 'Alex'])).toBe('Sam and Alex cheered your day');
    expect(cheerMessage(['Sam', 'Alex', 'Kim'])).toBe('Sam and 2 others cheered your day');
  });
});
