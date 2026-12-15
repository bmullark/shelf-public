import {
  eventListsOn,
  eventTimeLabel,
  isFinishedEvent,
  dayKey,
  dayKeyForValue,
  getMonthGrid,
  monthGridRange,
  bucketByDay,
  listDayKeys,
  listDateISO,
} from '@indy-kitty/shared';
import type { EventOccurrence, List, Task } from '@indy-kitty/shared';

// These assert local-time behaviour. Comparisons route through `dayKey` (which
// uses local date components) so they hold in any runtime timezone rather than
// relying on raw ISO-string prefixes.

describe('dayKey', () => {
  it('formats a local YYYY-MM-DD key', () => {
    expect(dayKey(new Date(2026, 7, 5))).toBe('2026-08-05');
    expect(dayKey(new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});

describe('dayKeyForValue', () => {
  it('handles ISO strings (List.deadline) and epoch strings (Task.deadline)', () => {
    expect(dayKeyForValue('2026-08-25T09:00:00.000Z')).toBe('2026-08-25');
    const epoch = String(new Date(2026, 7, 25, 9, 0).getTime());
    expect(dayKeyForValue(epoch)).toBe('2026-08-25');
  });

  it('returns null for missing / invalid values', () => {
    expect(dayKeyForValue(null)).toBeNull();
    expect(dayKeyForValue('')).toBeNull();
    expect(dayKeyForValue('nonsense')).toBeNull();
  });
});

describe('getMonthGrid', () => {
  it('returns 42 days, Monday-first, flagging current month + today', () => {
    // August 2026: 1st is a Saturday. Monday-first grid starts Mon Jul 27.
    const today = new Date(2026, 7, 15);
    const grid = getMonthGrid(2026, 7, today);
    expect(grid).toHaveLength(42);
    expect(grid[0].key).toBe('2026-07-27');
    expect(grid[0].inCurrentMonth).toBe(false);
    const aug1 = grid.find((d) => d.key === '2026-08-01');
    expect(aug1?.inCurrentMonth).toBe(true);
    expect(grid.find((d) => d.isToday)?.key).toBe('2026-08-15');
  });
});

describe('monthGridRange', () => {
  it('spans the full visible grid', () => {
    const { from, to } = monthGridRange(2026, 7);
    // Route through dayKey so the assertion is timezone-independent.
    expect(dayKey(new Date(from))).toBe('2026-07-27');
    // Grid ends Sun 2026-09-06.
    expect(dayKey(new Date(to))).toBe('2026-09-06');
  });
});

describe('bucketByDay', () => {
  it('buckets lists by deadline and tasks by deadline/startTime', () => {
    const lists = [
      { _id: 'l1', name: 'Wedding', type: 'event', deadline: '2026-08-25T14:00:00.000Z' },
    ] as unknown as List[];
    const tasks = [
      { _id: 't1', title: 'Book flights', startTime: String(new Date(2026, 7, 25, 9).getTime()) },
      { _id: 't2', title: 'No date' },
    ] as unknown as Task[];

    const buckets = bucketByDay(lists, tasks);
    expect(buckets['2026-08-25'].lists.map((l) => l._id)).toEqual(['l1']);
    expect(buckets['2026-08-25'].tasks.map((t) => t._id)).toEqual(['t1']);
    // Undated task is not bucketed anywhere.
    expect(Object.values(buckets).flatMap((b) => b.tasks).find((t) => t._id === 't2')).toBeUndefined();
  });

  it('buckets active event occurrences by local start day and skips cancelled ones', () => {
    const at = (h: number) => new Date(2026, 10, 25, h).toISOString();
    const occurrences = [
      { occurrenceDate: '2026-11-25', start: at(11), status: 'scheduled', event: { _id: 'e1' } },
      { occurrenceDate: '2026-11-25', start: at(18), status: 'cancelled', event: { _id: 'e2' } },
    ] as unknown as EventOccurrence[];

    const buckets = bucketByDay([], [], occurrences);
    expect(buckets['2026-11-25'].occurrences.map((o) => o.event._id)).toEqual(['e1']);
  });
});

describe('multi-day lists', () => {
  const at = (y: number, m: number, d: number, h = 0) => new Date(y, m, d, h).toISOString();

  it('covers every day from start to end', () => {
    expect(listDayKeys({ deadline: at(2026, 11, 5, 8), endsAt: at(2026, 11, 7, 18) })).toEqual(['2026-12-05', '2026-12-06', '2026-12-07']);
  });

  it('is a single day without an end, or with an end on the same day', () => {
    expect(listDayKeys({ deadline: at(2026, 11, 20) })).toEqual(['2026-12-20']);
    expect(listDayKeys({ deadline: at(2026, 11, 20, 19), endsAt: at(2026, 11, 20, 23) })).toEqual(['2026-12-20']);
    expect(listDayKeys({ deadline: null })).toEqual([]);
  });

  it('crosses month ends', () => {
    expect(listDayKeys({ deadline: at(2026, 11, 30), endsAt: at(2027, 0, 1) })).toEqual(['2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('buckets a trip onto each of its days', () => {
    const trip = { _id: 'p', name: 'Paris weekend', type: 'event', deadline: at(2026, 11, 5, 8), endsAt: at(2026, 11, 7, 18) } as unknown as List;
    const buckets = bucketByDay([trip], []);
    expect(Object.keys(buckets).sort()).toEqual(['2026-12-05', '2026-12-06', '2026-12-07']);
  });

  it('builds local ISO instants for list dates', () => {
    expect(new Date(listDateISO('2026-12-05', '08:30')).getHours()).toBe(8);
    expect(new Date(listDateISO('2026-12-05', '08:30', true)).getHours()).toBe(0);
    expect(new Date(listDateISO('2026-12-05')).getDate()).toBe(5);
  });
});

describe('eventListsOn / isFinishedEvent', () => {
  const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).toISOString();
  const dinner = { type: 'event' as const, deadline: at(2026, 12, 9, 19), endsAt: null };
  const trip = { type: 'event' as const, deadline: at(2026, 12, 8, 9), endsAt: at(2026, 12, 11, 18) };
  const project = { type: 'project' as const, deadline: at(2026, 12, 9), endsAt: null };

  it('lists the events on a day, multi-day ones included, earliest first', () => {
    expect(eventListsOn([dinner, trip, project], new Date(2026, 11, 9, 12))).toEqual([trip, dinner]);
    expect(eventListsOn([dinner, trip], new Date(2026, 11, 10, 12))).toEqual([trip]);
  });

  it('an event is over after its end, or from the day after with no end', () => {
    expect(isFinishedEvent(dinner, new Date(2026, 11, 9, 23))).toBe(false);
    expect(isFinishedEvent(dinner, new Date(2026, 11, 10, 0, 1))).toBe(true);
    expect(isFinishedEvent(trip, new Date(2026, 11, 11, 17))).toBe(false);
    expect(isFinishedEvent(trip, new Date(2026, 11, 11, 19))).toBe(true);
    expect(isFinishedEvent(project, new Date(2027, 0, 1))).toBe(false);
  });

  it('labels an event’s time on the day', () => {
    expect(eventTimeLabel({ ...dinner, endsAt: at(2026, 12, 9, 23) })).toBe('19:00–23:00');
    expect(eventTimeLabel(dinner)).toBe('19:00');
    expect(eventTimeLabel({ ...dinner, allDay: true })).toBe('All day');
  });
});
