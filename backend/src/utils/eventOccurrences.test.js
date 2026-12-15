const {
  isValidTimeZone,
  zonedToUtcMs,
  dateKeyInZone,
  expandOccurrences,
  previousOccurrence,
  applyOccurrenceException,
} = require('./eventOccurrences');

const ms = (iso) => new Date(iso).getTime();

// Piano lesson: every Wednesday 11:00 Amsterdam, 60 min, from 2026-11-04.
const lesson = (overrides = {}) => ({
  eventSchedule: {
    daysOfWeek: [3],
    intervalWeeks: 1,
    startTime: '11:00',
    durationMinutes: 60,
    timezone: 'Europe/Amsterdam',
    startDate: '2026-11-04',
    endDate: null,
    exceptions: [],
    ...overrides,
  },
});

describe('timezone helpers', () => {
  it('validates IANA zones', () => {
    expect(isValidTimeZone('Europe/Amsterdam')).toBe(true);
    expect(isValidTimeZone('Not/AZone')).toBe(false);
    expect(isValidTimeZone('')).toBe(false);
  });

  it('converts local wall-clock to UTC in winter and summer', () => {
    expect(new Date(zonedToUtcMs('2026-11-25', '11:00', 'Europe/Amsterdam')).toISOString())
      .toBe('2026-11-25T10:00:00.000Z');
    expect(new Date(zonedToUtcMs('2026-07-01', '11:00', 'Europe/Amsterdam')).toISOString())
      .toBe('2026-07-01T09:00:00.000Z');
  });

  it('derives the local date key', () => {
    expect(dateKeyInZone(ms('2026-11-24T23:30:00Z'), 'Europe/Amsterdam')).toBe('2026-11-25');
  });
});

describe('expandOccurrences', () => {
  const weekFrom = ms('2026-11-22T23:00:00Z'); // Mon 23 Nov 00:00 Amsterdam
  const weekTo = ms('2026-11-29T22:59:59Z');

  it('returns the weekly occurrence inside the window', () => {
    const occ = expandOccurrences(lesson(), weekFrom, weekTo);
    expect(occ).toHaveLength(1);
    expect(occ[0]).toMatchObject({
      occurrenceDate: '2026-11-25',
      date: '2026-11-25',
      startTime: '11:00',
      status: 'scheduled',
      start: '2026-11-25T10:00:00.000Z',
      end: '2026-11-25T11:00:00.000Z',
    });
  });

  it('keeps the wall-clock time across a DST change', () => {
    const occ = expandOccurrences(lesson({ startDate: '2026-03-18' }), ms('2026-03-23T00:00:00Z'), ms('2026-04-02T00:00:00Z'));
    expect(occ.map((o) => o.start)).toEqual(['2026-03-25T10:00:00.000Z', '2026-04-01T09:00:00.000Z']);
  });

  it('respects startDate, endDate and the bi-weekly interval', () => {
    const month = [ms('2026-11-01T00:00:00Z'), ms('2026-12-31T00:00:00Z')];
    expect(expandOccurrences(lesson({ startDate: '2026-11-20' }), ...month)[0].date).toBe('2026-11-25');
    expect(expandOccurrences(lesson({ endDate: '2026-11-12' }), ...month).map((o) => o.date))
      .toEqual(['2026-11-04', '2026-11-11']);
    expect(expandOccurrences(lesson({ intervalWeeks: 2 }), ...month).slice(0, 3).map((o) => o.date))
      .toEqual(['2026-11-04', '2026-11-18', '2026-12-02']);
  });

  it('supports several weekdays', () => {
    const occ = expandOccurrences(lesson({ daysOfWeek: [1, 4] }), weekFrom, weekTo);
    expect(occ.map((o) => o.date)).toEqual(['2026-11-23', '2026-11-26']);
  });

  it('marks cancelled occurrences and applies moves', () => {
    const cancelled = expandOccurrences(
      lesson({ exceptions: [{ date: '2026-11-25', status: 'cancelled' }] }), weekFrom, weekTo,
    );
    expect(cancelled[0].status).toBe('cancelled');

    const moved = expandOccurrences(
      lesson({ exceptions: [{ date: '2026-11-25', status: 'moved', newDate: '2026-11-27', newStartTime: '16:30' }] }),
      weekFrom, weekTo,
    );
    expect(moved[0]).toMatchObject({
      occurrenceDate: '2026-11-25', date: '2026-11-27', startTime: '16:30', status: 'moved',
      start: '2026-11-27T15:30:00.000Z',
    });
  });

  it('finds an occurrence moved into the window from outside it', () => {
    const occ = expandOccurrences(
      lesson({ exceptions: [{ date: '2026-12-02', status: 'moved', newDate: '2026-11-29' }] }),
      weekFrom, weekTo,
    );
    expect(occ.map((o) => o.occurrenceDate)).toEqual(['2026-11-25', '2026-12-02']);
  });

  it('returns nothing for non-events', () => {
    expect(expandOccurrences({}, weekFrom, weekTo)).toEqual([]);
    expect(expandOccurrences(lesson({ daysOfWeek: [] }), weekFrom, weekTo)).toEqual([]);
  });
});

describe('previousOccurrence', () => {
  it('skips cancelled occurrences', () => {
    const task = lesson({ exceptions: [{ date: '2026-11-18', status: 'cancelled' }] });
    expect(previousOccurrence(task, ms('2026-11-25T10:00:00Z')).date).toBe('2026-11-11');
  });

  it('is null before the series starts', () => {
    expect(previousOccurrence(lesson(), ms('2026-11-04T10:00:00Z'))).toBeNull();
  });
});

describe('applyOccurrenceException', () => {
  it('adds, replaces and clears overrides', () => {
    let ex = applyOccurrenceException([], { date: '2026-11-25', status: 'cancelled' });
    expect(ex).toEqual([{ date: '2026-11-25', status: 'cancelled' }]);
    ex = applyOccurrenceException(ex, { date: '2026-11-25', status: 'moved', newDate: '2026-11-26', newStartTime: '09:00' });
    expect(ex).toEqual([{ date: '2026-11-25', status: 'moved', newDate: '2026-11-26', newStartTime: '09:00' }]);
    expect(applyOccurrenceException(ex, { date: '2026-11-25', status: 'scheduled' })).toEqual([]);
  });
});
