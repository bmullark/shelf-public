import { addDaysToPlanDate } from '../planDate';

describe('addDaysToPlanDate', () => {
  it('moves to the next day', () => {
    expect(addDaysToPlanDate('2026-11-23', 1)).toBe('2026-11-24');
  });
  it('rolls over month and year boundaries', () => {
    expect(addDaysToPlanDate('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDaysToPlanDate('2026-12-31', 1)).toBe('2027-01-01');
  });
  it('is stable across DST changes', () => {
    expect(addDaysToPlanDate('2026-03-28', 1)).toBe('2026-03-29');
    expect(addDaysToPlanDate('2026-10-24', 1)).toBe('2026-10-25');
  });
  it('supports negative offsets', () => {
    expect(addDaysToPlanDate('2026-03-01', -1)).toBe('2026-02-28');
  });
});
