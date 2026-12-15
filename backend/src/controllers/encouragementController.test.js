jest.mock('../models/Encouragement', () => ({
  findOne: jest.fn(), create: jest.fn(), exists: jest.fn(), find: jest.fn(), NOTE_TTL_DAYS: 7,
}));
jest.mock('../models/User', () => ({ findById: jest.fn() }));
jest.mock('../utils/circleService', () => ({ projectFor: jest.fn(), viewableShares: jest.fn(), PERSON_FIELDS: 'name image_url' }));
jest.mock('../models/CircleMoment', () => ({ findOne: jest.fn() }));
jest.mock('../utils/circleCelebrations', () => ({ momentVisible: jest.fn() }));
jest.mock('../utils/circleNotifications', () => ({
  notifyCheer: jest.fn().mockResolvedValue(), notifyPlanNote: jest.fn().mockResolvedValue(), notifyNudge: jest.fn().mockResolvedValue(),
}));

const Encouragement = require('../models/Encouragement');
const User = require('../models/User');
const { projectFor, viewableShares } = require('../utils/circleService');
const CircleMoment = require('../models/CircleMoment');
const { momentVisible } = require('../utils/circleCelebrations');
const { notifyCheer, notifyPlanNote, notifyNudge } = require('../utils/circleNotifications');
const { sendEncouragement, markSeen } = require('./encouragementController');

const me = { _id: 'me', name: 'Sam' };
const selectable = (value) => ({ select: jest.fn().mockResolvedValue(value) });
const view = (items = []) => ({ detail: 'titles', progress: { done: 1, inProgress: 0, total: 2 }, items });

const call = async (handler, req) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await handler({ params: {}, query: {}, body: {}, user: me, ...req }, res, next);
  if (next.mock.calls.length) throw next.mock.calls[0][0];
  return res;
};

const recipient = (circlePreferences = {}) => ({ _id: 'alex', name: 'Alex', circlePreferences: { quietHours: { start: '00:00', end: '00:00' }, ...circlePreferences } });

beforeEach(() => {
  jest.clearAllMocks();
  User.findById.mockReturnValue(selectable(recipient()));
  projectFor.mockResolvedValue(view([{ task: 't1', title: 'Gym', status: 'done' }, { task: 't2', title: 'Read', status: 'todo' }]));
  Encouragement.findOne.mockResolvedValue(null);
  Encouragement.exists.mockResolvedValue(null);
  Encouragement.create.mockImplementation(async (doc) => ({ _id: 'e1', ...doc }));
});

describe('sendEncouragement', () => {
  it('cheers a visible day and notifies', async () => {
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', emoji: '👏' } });
    expect(Encouragement.create).toHaveBeenCalledWith(expect.objectContaining({ from: 'me', to: 'alex', targetKey: 'date:2026-12-13', emoji: '👏' }));
    expect(res.status).toHaveBeenCalledWith(201);
    expect(notifyCheer).toHaveBeenCalledWith('alex', me, '2026-12-13', false);
  });

  it('changes the emoji of an existing cheer without notifying again', async () => {
    const existing = { emoji: '👏', save: jest.fn() };
    Encouragement.findOne.mockResolvedValue(existing);
    await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', task: 't1', emoji: '🔥' } });
    expect(existing.emoji).toBe('🔥');
    expect(Encouragement.create).not.toHaveBeenCalled();
    expect(notifyCheer).not.toHaveBeenCalled();
  });

  it('only cheers items the follower can see as done', async () => {
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', task: 't2', emoji: '👏' } });
    expect(res.status).toHaveBeenCalledWith(400);
  });

  it('refuses when nothing is shared with the sender', async () => {
    projectFor.mockResolvedValue(null);
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'plan_note', day: '2026-12-13', text: 'Good luck' } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(Encouragement.create).not.toHaveBeenCalled();
  });

  it('quietly drops what the recipient has switched off', async () => {
    User.findById.mockReturnValue(selectable(recipient({ receive: { planNotes: false } })));
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'plan_note', day: '2026-12-13', text: 'Good luck' } });
    expect(res.status).toHaveBeenCalledWith(202);
    expect(res.json).toHaveBeenCalledWith({ delivered: false });
    expect(Encouragement.create).not.toHaveBeenCalled();
  });

  it('leaves a plan note that expires after a week', async () => {
    await call(sendEncouragement, { body: { to: 'alex', kind: 'plan_note', day: '2026-12-13', text: ' Good luck! ' } });
    expect(Encouragement.create).toHaveBeenCalledWith(expect.objectContaining({ kind: 'plan_note', text: 'Good luck!', expiresAt: expect.any(Date) }));
    expect(notifyPlanNote).toHaveBeenCalled();
  });

  it('allows one nudge per person per day', async () => {
    await call(sendEncouragement, { body: { to: 'alex', kind: 'nudge', template: 'you_got_this' } });
    expect(notifyNudge).toHaveBeenCalledWith('alex', me, 'you_got_this', '', false);

    Encouragement.exists.mockResolvedValue({ _id: 'n' });
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'nudge', template: 'you_got_this' } });
    expect(res.status).toHaveBeenCalledWith(429);
  });

  it('keeps pushes quiet inside the recipient’s quiet hours', async () => {
    User.findById.mockReturnValue(selectable(recipient({ quietHours: { start: '00:00', end: '23:59' }, timezone: 'UTC' })));
    await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', emoji: '👏' } });
    expect(notifyCheer).toHaveBeenCalledWith('alex', me, '2026-12-13', true);
  });

  it('refuses encouraging yourself', async () => {
    const res = await call(sendEncouragement, { body: { to: 'me', kind: 'cheer', day: '2026-12-13', emoji: '👏' } });
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('markSeen', () => {
  it('only dismisses your own', async () => {
    Encouragement.findOne.mockResolvedValue(null);
    const res = await call(markSeen, { params: { id: 'e1' } });
    expect(Encouragement.findOne).toHaveBeenCalledWith({ _id: 'e1', to: 'me' });
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

describe('cheering a moment', () => {
  const moment = { _id: 'm1', owner: 'alex', day: '2026-12-12', subject: 'daily_plan' };

  it('cheers a moment I can see, on the moment’s day', async () => {
    CircleMoment.findOne.mockResolvedValue(moment);
    viewableShares.mockResolvedValue([{ subject: 'daily_plan' }]);
    momentVisible.mockReturnValue(true);
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', moment: 'm1', emoji: '🎉' } });
    expect(Encouragement.create).toHaveBeenCalledWith(expect.objectContaining({ targetKey: 'moment:m1', day: '2026-12-12', emoji: '🎉' }));
    expect(projectFor).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('404s on a moment shared through something I no longer see', async () => {
    CircleMoment.findOne.mockResolvedValue(moment);
    viewableShares.mockResolvedValue([]);
    momentVisible.mockReturnValue(false);
    const res = await call(sendEncouragement, { body: { to: 'alex', kind: 'cheer', day: '2026-12-13', moment: 'm1', emoji: '🎉' } });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(Encouragement.create).not.toHaveBeenCalled();
  });
});
