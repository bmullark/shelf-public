const { getWeekStartDate, computeTargetWeekStart } = require('./reminderWeek');

describe('getWeekStartDate', () => {
  it('returns the Monday of the week for any day (Mon … Sun)', () => {
    // 2026-08-24 is a Monday; week runs Mon 08-24 … Sun 08-30.
    expect(getWeekStartDate(new Date('2026-08-24T00:00:00Z'))).toBe('2026-08-24');
    expect(getWeekStartDate(new Date('2026-08-26T12:00:00Z'))).toBe('2026-08-24'); // Wed
    expect(getWeekStartDate(new Date('2026-08-30T23:00:00Z'))).toBe('2026-08-24'); // Sun
    expect(getWeekStartDate(new Date('2026-08-31T00:00:00Z'))).toBe('2026-08-31'); // next Mon
  });
});

describe('computeTargetWeekStart', () => {
  it('maps sunday_evening to the upcoming week', () => {
    // Fires Sun 08-30 evening -> plan the week starting Mon 08-31.
    expect(computeTargetWeekStart('sunday_evening', new Date('2026-08-30T20:00:00Z'))).toBe('2026-08-31');
  });

  it('maps monday_morning and weekend reminders to the current week', () => {
    expect(computeTargetWeekStart('monday_morning', new Date('2026-08-24T07:00:00Z'))).toBe('2026-08-24');
    expect(computeTargetWeekStart('weekend', new Date('2026-08-28T18:00:00Z'))).toBe('2026-08-24');
  });
});
