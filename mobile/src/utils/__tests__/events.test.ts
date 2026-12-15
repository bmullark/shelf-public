import {
  describeEventSchedule,
  formatDuration,
  formatTimeRange,
  occurrencesByDay,
  prepPromptText,
  relativeDayLabel,
  localDayRange,
  dayKey,
} from '@indy-kitty/shared';
import type { EventOccurrence } from '@indy-kitty/shared';

// Build instants from local components so assertions hold in any runtime TZ.
const local = (y: number, m: number, d: number, h = 0, mi = 0) => new Date(y, m - 1, d, h, mi).toISOString();

const occ = (overrides: Partial<EventOccurrence> = {}): EventOccurrence => ({
  occurrenceDate: '2026-11-25',
  date: '2026-11-25',
  startTime: '11:00',
  durationMinutes: 60,
  start: local(2026, 11, 25, 11),
  end: local(2026, 11, 25, 12),
  status: 'scheduled',
  event: {
    _id: 'e1',
    title: 'Piano lesson',
    eventSchedule: {
      daysOfWeek: [3], intervalWeeks: 1, startTime: '11:00', durationMinutes: 60,
      timezone: 'Europe/Amsterdam', startDate: '2026-11-04', exceptions: [],
    },
  },
  linkedTasks: [{ _id: 't1', title: 'Practice scales', state: 'todo' }],
  prepCompletions: 0,
  ...overrides,
});

describe('formatting', () => {
  it('formats durations and time ranges', () => {
    expect(formatDuration(45)).toBe('45 min');
    expect(formatDuration(60)).toBe('1 h');
    expect(formatDuration(90)).toBe('1 h 30');
    expect(formatTimeRange(occ())).toBe('11:00–12:00');
  });

  it('describes schedules Monday-first', () => {
    expect(describeEventSchedule({ daysOfWeek: [3], intervalWeeks: 1, startTime: '11:00', durationMinutes: 60 }))
      .toBe('Every Wed · 11:00 · 1 h');
    expect(describeEventSchedule({ daysOfWeek: [0, 1, 4], intervalWeeks: 2, startTime: '18:30', durationMinutes: 45 }))
      .toBe('Every 2 weeks · Mon, Thu, Sun · 18:30 · 45 min');
  });

  it('labels days relative to now', () => {
    const now = new Date(2026, 10, 24, 9);
    expect(relativeDayLabel(local(2026, 11, 24, 18), now)).toBe('Today');
    expect(relativeDayLabel(local(2026, 11, 25, 11), now)).toBe('Tomorrow');
    expect(relativeDayLabel(local(2026, 11, 27, 11), now)).toBe('Fri 27 Nov');
  });
});

describe('occurrencesByDay', () => {
  it('buckets by local start day, sorted', () => {
    const late = occ({ start: local(2026, 11, 25, 18), end: local(2026, 11, 25, 19) });
    const other = occ({ start: local(2026, 11, 26, 9), end: local(2026, 11, 26, 10) });
    const buckets = occurrencesByDay([late, other, occ()]);
    expect(buckets['2026-11-25'].map((o) => o.start)).toEqual([occ().start, late.start]);
    expect(buckets['2026-11-26']).toHaveLength(1);
  });
});

describe('prepPromptText', () => {
  const now = new Date(2026, 10, 23, 9);

  it('nudges when nothing has been logged', () => {
    expect(prepPromptText(occ(), now)).toBe('Piano lesson Wed 25 Nov 11:00 — nothing logged since last time. Time to prep?');
  });

  it('reports progress when prep was logged', () => {
    expect(prepPromptText(occ({ prepCompletions: 2 }), now)).toMatch(/prepped 2× since last time/);
  });

  it('is null without linked tasks, when cancelled, or once started', () => {
    expect(prepPromptText(occ({ linkedTasks: [] }), now)).toBeNull();
    expect(prepPromptText(occ({ status: 'cancelled' }), now)).toBeNull();
    expect(prepPromptText(occ(), new Date(2026, 10, 25, 12))).toBeNull();
  });
});

describe('localDayRange', () => {
  it('spans the local day', () => {
    const { from, to } = localDayRange(new Date(2026, 10, 25, 15));
    expect(dayKey(new Date(from))).toBe('2026-11-25');
    expect(dayKey(new Date(to))).toBe('2026-11-25');
    expect(new Date(to).getTime() - new Date(from).getTime()).toBe(24 * 60 * 60 * 1000 - 1);
  });
});
