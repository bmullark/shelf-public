import type { List, Task } from '@indy-kitty/shared';
import { computeWeekStart, weekStartForReminder, getDeadlinesInWeek } from '../week';

describe('computeWeekStart', () => {
  it('returns the same Monday for any day in the week', () => {
    // 2026-08-24 is a Monday; the week runs Mon 08-24 … Sun 08-30.
    expect(computeWeekStart(new Date('2026-08-24T00:00:00Z'))).toBe('2026-08-24');
    expect(computeWeekStart(new Date('2026-08-24T20:00:00Z'))).toBe('2026-08-24');
    expect(computeWeekStart(new Date('2026-08-26T12:00:00Z'))).toBe('2026-08-24'); // Wed
    expect(computeWeekStart(new Date('2026-08-30T23:59:59Z'))).toBe('2026-08-24'); // Sun
  });

  it('rolls to the next Monday once the week turns over', () => {
    expect(computeWeekStart(new Date('2026-08-31T00:00:00Z'))).toBe('2026-08-31'); // next Mon
  });
});

describe('weekStartForReminder', () => {
  it('maps sunday_evening to the upcoming week and others to the current week', () => {
    const sundayEve = new Date('2026-08-30T20:00:00Z'); // last day of week 08-24
    const mondayMorn = new Date('2026-08-24T07:00:00Z');
    const fridayEve = new Date('2026-08-28T18:00:00Z');
    expect(weekStartForReminder('weekly_plan_reminder', 'sunday_evening', sundayEve)).toBe('2026-08-31');
    expect(weekStartForReminder('weekly_plan_reminder', 'monday_morning', mondayMorn)).toBe('2026-08-24');
    expect(weekStartForReminder('weekend_plan_reminder', undefined, fridayEve)).toBe('2026-08-24');
  });
});

describe('getDeadlinesInWeek', () => {
  const weekStart = '2026-08-24'; // Mon … Sun 2026-08-30

  const makeList = (over: Partial<List>): List => ({
    _id: 'l1', name: 'Trip', type: 'standard', owner: 'u1', members: [], admins: [],
    settings: {} as List['settings'], isDefault: false, createdAt: '', updatedAt: '', ...over,
  });
  const makeTask = (over: Partial<Task>): Task => ({
    _id: 't1', title: 'Book flight', owner: 'u1', assignees: [], state: 'todo',
    createdAt: '', updatedAt: '', ...over,
  });

  it('includes list and task deadlines inside the week, sorted', () => {
    const wed = new Date('2026-08-26T09:00:00Z');
    const fri = new Date('2026-08-28T09:00:00Z');
    const lists = [makeList({ deadline: fri.toISOString() })];
    const tasks = [makeTask({ deadline: String(wed.getTime()) })];

    const result = getDeadlinesInWeek(lists, tasks, weekStart);
    expect(result.map((d) => d.kind)).toEqual(['task', 'list']); // wed before fri
    expect(result[0].day).toBe(3); // Wednesday
    expect(result[1].day).toBe(5); // Friday
  });

  it('includes the Sunday tail of the week', () => {
    const sun = new Date('2026-08-30T09:00:00Z');
    const result = getDeadlinesInWeek([makeList({ deadline: sun.toISOString() })], [], weekStart);
    expect(result).toHaveLength(1);
    expect(result[0].day).toBe(0); // Sunday
  });

  it('excludes deadlines outside the week window', () => {
    const nextWeek = new Date('2026-08-31T09:00:00Z'); // next Monday
    const lists = [makeList({ deadline: nextWeek.toISOString() })];
    expect(getDeadlinesInWeek(lists, [], weekStart)).toHaveLength(0);
  });

  it('ignores done and template tasks', () => {
    const wed = String(new Date('2026-08-26T09:00:00Z').getTime());
    const tasks = [
      makeTask({ _id: 'done', deadline: wed, state: 'done' }),
      makeTask({ _id: 'tmpl', deadline: wed, isTemplate: true }),
    ];
    expect(getDeadlinesInWeek([], tasks, weekStart)).toHaveLength(0);
  });
});
