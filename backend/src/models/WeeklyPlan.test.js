const mongoose = require('mongoose');
const WeeklyPlan = require('./WeeklyPlan');

const oid = () => new mongoose.Types.ObjectId();

describe('WeeklyPlan.getWeekStart', () => {
  const iso = (d) => d.toISOString().split('T')[0];

  it('returns the Monday for any day in the Mon … Sun week', () => {
    expect(iso(WeeklyPlan.getWeekStart(new Date('2026-08-24T00:00:00Z')))).toBe('2026-08-24'); // Mon
    expect(iso(WeeklyPlan.getWeekStart(new Date('2026-08-26T12:00:00Z')))).toBe('2026-08-24'); // Wed
    expect(iso(WeeklyPlan.getWeekStart(new Date('2026-08-30T23:59:00Z')))).toBe('2026-08-24'); // Sun
    expect(iso(WeeklyPlan.getWeekStart(new Date('2026-08-31T00:00:00Z')))).toBe('2026-08-31'); // next Mon
  });

  it('getWeekEnd is the following Sunday end-of-day', () => {
    const start = WeeklyPlan.getWeekStart(new Date('2026-08-26T12:00:00Z'));
    const end = WeeklyPlan.getWeekEnd(start);
    expect(iso(end)).toBe('2026-08-30'); // Sunday
    expect(end.getUTCHours()).toBe(23);
  });
});

describe('WeeklyPlan.normalizeIntentions', () => {
  it('keeps list- and label-based intents, trims labels, clamps targetCount', () => {
    const result = WeeklyPlan.normalizeIntentions([
      { list: 'abc', targetCount: 3, fromQuota: true },
      { label: '  Call mum  ', targetCount: 2 },
      { label: '   ' }, // dropped: blank label, no list
      {}, // dropped: neither list nor label
      { label: 'Over cap', targetCount: 99 },
    ]);
    expect(result).toHaveLength(3);
    expect(result[0]).toMatchObject({ list: 'abc', targetCount: 3, fromQuota: true });
    expect(result[1]).toMatchObject({ label: 'Call mum', targetCount: 2, fromQuota: false });
    expect(result[2].targetCount).toBe(21); // clamped
  });

  it('defaults targetCount to 1 when omitted', () => {
    const [only] = WeeklyPlan.normalizeIntentions([{ label: 'Read' }]);
    expect(only.targetCount).toBe(1);
  });

  it('preserves a linked task on a free-text intent', () => {
    const [only] = WeeklyPlan.normalizeIntentions([{ label: 'Call mum', task: 'task-1' }]);
    expect(only.task).toBe('task-1');
  });
});

describe('WeeklyPlan focus lists', () => {
  const makePlan = () => {
    const plan = new WeeklyPlan({ user: oid(), weekStartDate: new Date('2026-08-24T00:00:00Z') });
    plan.save = jest.fn().mockResolvedValue(plan);
    return plan;
  };

  it('adds a focus list and dedups by list id', async () => {
    const plan = makePlan();
    const listId = oid();

    await plan.addFocusList(listId);
    expect(plan.focusLists).toHaveLength(1);
    expect(plan.focusLists[0].list.toString()).toBe(listId.toString());

    await plan.addFocusList(listId); // same list — no duplicate
    expect(plan.focusLists).toHaveLength(1);
  });

  it('removes a focus list', async () => {
    const plan = makePlan();
    const keep = oid();
    const drop = oid();
    await plan.addFocusList(keep);
    await plan.addFocusList(drop);

    await plan.removeFocusList(drop);
    expect(plan.focusLists).toHaveLength(1);
    expect(plan.focusLists[0].list.toString()).toBe(keep.toString());
  });
});

describe('WeeklyPlan item estimatedDay', () => {
  it('defaults estimatedDay to null (any day, not Sunday)', () => {
    const plan = new WeeklyPlan({
      user: oid(),
      weekStartDate: new Date('2026-08-24T00:00:00Z'),
      items: [{ task: oid() }],
    });
    expect(plan.items[0].estimatedDay).toBeNull();
  });

  it('addTask defaults to no specific day', async () => {
    const plan = new WeeklyPlan({ user: oid(), weekStartDate: new Date('2026-08-24T00:00:00Z') });
    plan.save = jest.fn().mockResolvedValue(plan);

    await plan.addTask(oid());
    expect(plan.items).toHaveLength(1);
    expect(plan.items[0].estimatedDay).toBeNull();
  });
});
