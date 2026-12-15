jest.mock('../models/CircleShare', () => ({ find: jest.fn() }));
jest.mock('../models/CircleFollow', () => ({ find: jest.fn() }));
jest.mock('../models/CircleMoment', () => ({ create: jest.fn(), find: jest.fn() }));
jest.mock('../models/Encouragement', () => ({ find: jest.fn() }));
jest.mock('../models/Group', () => ({ find: jest.fn() }));
jest.mock('../models/User', () => ({ find: jest.fn() }));
jest.mock('./notificationService', () => ({ createNotification: jest.fn().mockResolvedValue({}) }));
jest.mock('./circleService', () => ({
  dayFor: jest.fn(), weekFor: jest.fn(), listsFor: jest.fn(), viewableShares: jest.fn(),
  subjectOf: (s) => s.subject || 'daily_plan', PERSON_FIELDS: 'name image_url',
}));

const CircleShare = require('../models/CircleShare');
const CircleFollow = require('../models/CircleFollow');
const CircleMoment = require('../models/CircleMoment');
const Encouragement = require('../models/Encouragement');
const Group = require('../models/Group');
const User = require('../models/User');
const { createNotification } = require('./notificationService');
const { dayFor, weekFor, listsFor, viewableShares } = require('./circleService');
const { celebrateMyProgress, celebrateList, momentsFor, momentMessage } = require('./circleCelebrations');

const owner = { _id: 'sam', name: 'Sam', circlePreferences: { timezone: 'UTC' } };
const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });
const dayShare = { _id: 's1', owner: 'sam', subject: 'daily_plan', detail: 'progress', audience: { user: 'alex' } };
const quietPrefs = { quietHours: { start: '00:00', end: '00:00' } };

beforeEach(() => {
  jest.clearAllMocks();
  CircleMoment.create.mockImplementation(async (doc) => ({ _id: 'm1', ...doc }));
  CircleFollow.find.mockResolvedValue([
    { share: 's1', follower: 'alex', status: 'following' },
  ]);
  Group.find.mockReturnValue(selectable([]));
  User.find.mockReturnValue(selectable([{ _id: 'alex', circlePreferences: quietPrefs }]));
});

describe('celebrateMyProgress', () => {
  it('does nothing without a celebrating share', async () => {
    CircleShare.find.mockResolvedValue([]);
    expect(await celebrateMyProgress(owner)).toEqual([]);
    expect(dayFor).not.toHaveBeenCalled();
  });

  it('records a finished day once and tells followers', async () => {
    CircleShare.find.mockResolvedValue([dayShare]);
    dayFor.mockResolvedValue({ progress: { done: 3, total: 3 } });
    const [moment] = await celebrateMyProgress(owner);
    expect(moment).toMatchObject({ kind: 'day_done', key: expect.stringMatching(/^day:\d{4}-\d{2}-\d{2}$/) });
    expect(createNotification).toHaveBeenCalledWith(expect.objectContaining({ recipientId: 'alex', type: 'circle_celebration', quiet: false }));
  });

  it('stays quiet when the day isn’t finished or the moment already happened', async () => {
    CircleShare.find.mockResolvedValue([dayShare]);
    dayFor.mockResolvedValue({ progress: { done: 2, total: 3 } });
    expect(await celebrateMyProgress(owner)).toEqual([]);
    dayFor.mockResolvedValue({ progress: { done: 3, total: 3 } });
    CircleMoment.create.mockRejectedValue(Object.assign(new Error('dup'), { code: 11000 }));
    expect(await celebrateMyProgress(owner)).toEqual([]);
    expect(createNotification).not.toHaveBeenCalled();
  });

  it('skips followers who switched celebrations off', async () => {
    CircleShare.find.mockResolvedValue([dayShare]);
    dayFor.mockResolvedValue({ progress: { done: 1, total: 1 } });
    User.find.mockReturnValue(selectable([{ _id: 'alex', circlePreferences: { ...quietPrefs, receive: { celebrations: false } } }]));
    await celebrateMyProgress(owner);
    expect(createNotification).not.toHaveBeenCalled();
  });

  it('names a met intention only when every week share shows titles', async () => {
    CircleShare.find.mockResolvedValue([{ ...dayShare, _id: 'w1', subject: 'weekly_intentions', detail: 'titles' }]);
    weekFor.mockResolvedValue({ weekStart: '2026-12-07', intentions: [{ _id: 'i1', label: 'Gym', met: true }, { _id: 'i2', label: 'Read', met: false }] });
    const created = await celebrateMyProgress(owner);
    expect(weekFor).toHaveBeenCalledWith('sam', expect.any(String), 'titles');
    expect(created).toEqual([expect.objectContaining({ kind: 'intention_met', key: 'intention:2026-12-07:i1', label: 'Gym' })]);
  });
});

describe('celebrateList', () => {
  it('celebrates a finished shared list for each owner sharing it', async () => {
    CircleShare.find.mockResolvedValue([{ ...dayShare, subject: 'list', list: 'l1', celebrate: true }]);
    User.find
      .mockReturnValueOnce(selectable([owner]))
      .mockReturnValue(selectable([{ _id: 'alex', circlePreferences: quietPrefs }]));
    listsFor.mockResolvedValue([{ _id: 'l1', name: 'Wedding', progress: { done: 4, total: 4 } }]);
    const [moment] = await celebrateList('l1');
    expect(moment).toMatchObject({ kind: 'list_done', key: 'list:l1', label: 'Wedding' });
  });
});

describe('momentsFor', () => {
  it('shows recent moments only through a share I can still see, with my cheer', async () => {
    CircleFollow.find.mockReturnValue(selectable([{ owner: 'sam' }]));
    const moments = [
      { _id: 'm1', owner: { _id: 'sam', name: 'Sam' }, kind: 'day_done', subject: 'daily_plan', day: '2026-12-13' },
      { _id: 'm2', owner: { _id: 'sam', name: 'Sam' }, kind: 'list_done', subject: 'list', list: 'secret', day: '2026-12-13' },
    ];
    CircleMoment.find.mockReturnValue({ populate: () => ({ sort: () => ({ limit: jest.fn().mockResolvedValue(moments) }) }) });
    viewableShares.mockResolvedValue([{ subject: 'daily_plan' }]);
    Encouragement.find.mockReturnValue(selectable([{ targetKey: 'moment:m1', emoji: '🎉' }]));
    const result = await momentsFor('alex');
    expect(result).toEqual([expect.objectContaining({ _id: 'm1', myCheer: '🎉', person: { _id: 'sam', name: 'Sam' } })]);
  });
});

describe('momentMessage', () => {
  it('reads warmly for each kind', () => {
    expect(momentMessage('Sam', { kind: 'day_done' })).toMatch(/Sam finished everything/);
    expect(momentMessage('Sam', { kind: 'list_done', label: 'Wedding' })).toBe('Sam finished Wedding 🎉');
    expect(momentMessage('Sam', { kind: 'intention_met', label: '' })).toBe('Sam met a weekly goal 🎉');
  });
});
