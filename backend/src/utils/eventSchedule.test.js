const { normalizeEventSchedule } = require('./eventSchedule');

const valid = {
  daysOfWeek: [3, 3, 1],
  startTime: '11:00',
  durationMinutes: 45,
  timezone: 'Europe/Amsterdam',
  startDate: '2026-11-04',
  location: '  Music school ',
};

describe('normalizeEventSchedule', () => {
  it('normalises a valid payload with defaults', () => {
    const { value, error } = normalizeEventSchedule(valid);
    expect(error).toBeUndefined();
    expect(value).toEqual({
      daysOfWeek: [1, 3],
      intervalWeeks: 1,
      startTime: '11:00',
      durationMinutes: 45,
      timezone: 'Europe/Amsterdam',
      startDate: '2026-11-04',
      endDate: null,
      location: 'Music school',
      exceptions: [],
    });
  });

  it('clears with null', () => {
    expect(normalizeEventSchedule(null)).toEqual({ value: null });
  });

  it('keeps server-owned exceptions from the existing schedule', () => {
    const existing = { exceptions: [{ date: '2026-11-25', status: 'cancelled' }] };
    const { value } = normalizeEventSchedule({ ...valid, exceptions: [] }, existing);
    expect(value.exceptions).toEqual(existing.exceptions);
  });

  it.each([
    [{ daysOfWeek: [] }, /daysOfWeek/],
    [{ startTime: '25:00' }, /startTime/],
    [{ startDate: 'tomorrow' }, /startDate/],
    [{ endDate: '2026-01-01' }, /before startDate/],
    [{ timezone: 'Mars/Base' }, /timezone/],
    [{ intervalWeeks: 6 }, /intervalWeeks/],
    [{ durationMinutes: 2 }, /durationMinutes/],
  ])('rejects %o', (override, message) => {
    expect(normalizeEventSchedule({ ...valid, ...override }).error).toMatch(message);
  });
});
