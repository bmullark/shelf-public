const { toMillis, isEpochInWindow, tasksInWindow } = require('./calendarWindow');

// Window: 2026-08-24T00:00Z .. 2026-08-31T00:00Z
const FROM = new Date('2026-08-24T00:00:00Z').getTime();
const TO = new Date('2026-08-31T00:00:00Z').getTime();
const at = (iso) => String(new Date(iso).getTime());

describe('toMillis', () => {
  it('parses epoch strings and passes through numbers', () => {
    expect(toMillis('1000')).toBe(1000);
    expect(toMillis(1000)).toBe(1000);
  });

  it('returns null for empty / invalid values', () => {
    expect(toMillis('')).toBeNull();
    expect(toMillis(null)).toBeNull();
    expect(toMillis(undefined)).toBeNull();
    expect(toMillis('not-a-number')).toBeNull();
  });
});

describe('isEpochInWindow', () => {
  it('includes the inclusive boundaries', () => {
    expect(isEpochInWindow(String(FROM), FROM, TO)).toBe(true);
    expect(isEpochInWindow(String(TO), FROM, TO)).toBe(true);
  });

  it('excludes values outside the window', () => {
    expect(isEpochInWindow(at('2026-08-23T23:59:59Z'), FROM, TO)).toBe(false);
    expect(isEpochInWindow(at('2026-09-01T00:00:00Z'), FROM, TO)).toBe(false);
  });

  it('is false for missing values', () => {
    expect(isEpochInWindow(null, FROM, TO)).toBe(false);
    expect(isEpochInWindow('', FROM, TO)).toBe(false);
  });
});

describe('tasksInWindow', () => {
  it('keeps tasks whose deadline or startTime lands in the window', () => {
    const tasks = [
      { title: 'in-by-deadline', deadline: at('2026-08-26T10:00:00Z') },
      { title: 'in-by-startTime', startTime: at('2026-08-25T09:00:00Z') },
      { title: 'out', deadline: at('2026-09-05T10:00:00Z') },
      { title: 'undated' },
    ];
    const result = tasksInWindow(tasks, FROM, TO).map((t) => t.title);
    expect(result).toEqual(['in-by-deadline', 'in-by-startTime']);
  });
});
