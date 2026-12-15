const { todayIn, isQuietTime, isPaused, canView, widestDetail, projectDay, dateKey } = require('./circleProjection');

const task = (id, title, extra = {}) => ({ _id: id, title, state: 'todo', ...extra });

describe('projectDay', () => {
  const plan = {
    items: [
      { task: task('a', 'Gym'), status: 'completed', order: 1 },
      { task: task('b', 'Doctor', { hiddenFromCircle: true }), status: 'planned', order: 0 },
      { task: task('c', 'Write'), status: 'in_progress', order: 2 },
      { task: task('d', 'Call bank'), status: 'skipped', order: 3 },
      { task: task('e', 'Read', { state: 'done' }), status: 'planned', order: 4 },
      { task: 'unpopulated', status: 'planned', order: 5 },
    ],
  };

  it('counts without hidden or skipped items and shows no titles at progress detail', () => {
    expect(projectDay(plan, 'progress')).toEqual({ detail: 'progress', progress: { done: 2, inProgress: 1, total: 3 }, items: [] });
  });

  it('lists the visible titles in plan order at titles detail', () => {
    expect(projectDay(plan, 'titles').items).toEqual([
      { task: 'a', title: 'Gym', status: 'done' },
      { task: 'c', title: 'Write', status: 'in_progress' },
      { task: 'e', title: 'Read', status: 'done' },
    ]);
  });

  it('handles a missing plan', () => {
    expect(projectDay(null, 'titles').progress).toEqual({ done: 0, inProgress: 0, total: 0 });
  });
});

describe('canView', () => {
  const now = new Date('2026-12-13T12:00:00Z');
  const follow = { status: 'following' };

  it('lets a followed person see a share made to them', () => {
    expect(canView({ share: { audience: { user: 'v' } }, follow, viewerId: 'v' }, now)).toBe(true);
  });

  it('refuses pending or declined follows and paused shares', () => {
    expect(canView({ share: { audience: { user: 'v' } }, follow: { status: 'pending' }, viewerId: 'v' }, now)).toBe(false);
    expect(canView({ share: { audience: { user: 'v' } }, follow: { status: 'declined' }, viewerId: 'v' }, now)).toBe(false);
    expect(canView({ share: { audience: { user: 'v' }, pausedUntil: '2026-12-14T00:00:00Z' }, follow, viewerId: 'v' }, now)).toBe(false);
  });

  it('still shows the day to a muted follower', () => {
    expect(canView({ share: { audience: { user: 'v' } }, follow: { status: 'muted' }, viewerId: 'v' }, now)).toBe(true);
  });

  it('stops at once when the viewer leaves the group', () => {
    const share = { audience: { group: 'g' } };
    expect(canView({ share, follow, viewerId: 'v', groupMemberIds: ['v', 'o'] }, now)).toBe(true);
    expect(canView({ share, follow, viewerId: 'v', groupMemberIds: ['o'] }, now)).toBe(false);
  });
});

describe('isQuietTime', () => {
  const prefs = { quietHours: { start: '22:00', end: '07:00' }, timezone: 'Europe/Amsterdam' };

  it('wraps past midnight in the recipient’s timezone', () => {
    expect(isQuietTime(prefs, new Date('2026-12-13T22:30:00Z'))).toBe(true); // 23:30 Amsterdam
    expect(isQuietTime(prefs, new Date('2026-12-13T05:30:00Z'))).toBe(true); // 06:30
    expect(isQuietTime(prefs, new Date('2026-12-13T06:30:00Z'))).toBe(false); // 07:30
  });

  it('is never quiet when start equals end', () => {
    expect(isQuietTime({ quietHours: { start: '09:00', end: '09:00' } })).toBe(false);
  });
});

describe('dates and pauses', () => {
  it('reads today in a timezone and a plan date key', () => {
    expect(todayIn('Pacific/Auckland', new Date('2026-12-13T12:00:00Z'))).toBe('2026-12-14');
    expect(dateKey(new Date('2026-12-13T00:00:00Z'))).toBe('2026-12-13');
  });

  it('treats a past pause as over', () => {
    const now = new Date('2026-12-13T12:00:00Z');
    expect(isPaused('2026-12-12T00:00:00Z', now)).toBe(false);
    expect(isPaused(null, now)).toBe(false);
  });

  it('picks the widest detail', () => {
    expect(widestDetail([{ detail: 'progress' }, { detail: 'titles' }])).toBe('titles');
    expect(widestDetail([{ detail: 'progress' }])).toBe('progress');
  });
});

describe('projectWeek', () => {
  const { projectWeek } = require('./circleProjection');
  const gym = { _id: 'gym', name: 'Gym' };
  const intentions = [
    { _id: 'i1', list: gym, targetCount: 3 },
    { _id: 'i2', label: 'Call Mum', task: { _id: 'call', hiddenFromCircle: false }, targetCount: 1 },
    { _id: 'i3', label: 'Doctor', task: { _id: 'doc', hiddenFromCircle: true }, targetCount: 1 },
  ];
  const plans = [
    { items: [{ status: 'completed', task: { _id: 'g1', list: 'gym' } }, { status: 'planned', task: { _id: 'call', list: 'x' } }] },
    { items: [{ status: 'planned', task: { _id: 'g1', list: 'gym', state: 'done' } }, { status: 'skipped', task: { _id: 'g2', list: 'gym' } }] },
    { items: [{ status: 'completed', task: { _id: 'call', list: 'x' } }, { status: 'completed', task: { _id: 'g3', list: 'gym', hiddenFromCircle: true } }] },
  ];

  it('counts done days per intention and leaves hidden ones out', () => {
    expect(projectWeek(intentions, plans, 'titles')).toEqual([
      { _id: 'i1', label: 'Gym', done: 2, target: 3, met: false },
      { _id: 'i2', label: 'Call Mum', done: 1, target: 1, met: true },
    ]);
  });

  it('hides labels at progress detail', () => {
    expect(projectWeek(intentions, plans, 'progress').map((i) => i.label)).toEqual([null, null]);
  });

  it('copes with no weekly plan', () => {
    expect(projectWeek(undefined, plans, 'titles')).toEqual([]);
  });
});

describe('projectList', () => {
  const { projectList, isDone } = require('./circleProjection');
  const list = { _id: 'l1', name: 'Wedding' };
  const tasks = [
    { _id: 'a', title: 'Venue', state: 'done' },
    { _id: 'b', title: 'Cake', state: 'in_progress' },
    { _id: 'c', title: 'Surprise', state: 'todo', hiddenFromCircle: true },
    { _id: 'd', title: 'Rings', state: 'todo' },
  ];

  it('gives progress, open titles first, without hidden items', () => {
    expect(projectList(list, tasks, 'titles')).toEqual({
      _id: 'l1',
      name: 'Wedding',
      detail: 'titles',
      progress: { done: 1, inProgress: 1, total: 3 },
      items: [
        { task: 'b', title: 'Cake', status: 'in_progress' },
        { task: 'd', title: 'Rings', status: 'todo' },
        { task: 'a', title: 'Venue', status: 'done' },
      ],
    });
  });

  it('keeps the name but no titles at progress detail', () => {
    const view = projectList(list, tasks, 'progress');
    expect(view.name).toBe('Wedding');
    expect(view.items).toEqual([]);
  });

  it('is done only when something is there and all of it is done', () => {
    expect(isDone({ done: 0, total: 0 })).toBe(false);
    expect(isDone({ done: 2, total: 2 })).toBe(true);
    expect(isDone({ done: 1, total: 2 })).toBe(false);
  });
});
