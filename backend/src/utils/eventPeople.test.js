const { withAttendance, withoutAttendance, finishedEventFilter, visibleTaskFilter } = require('./eventPeople');

const NOW = new Date('2026-12-08T12:00:00Z');

describe('withAttendance', () => {
  it('adds an invited row with no reply time', () => {
    expect(withAttendance([], 'u1', 'invited', NOW)).toEqual([{ user: 'u1', status: 'invited', respondedAt: null }]);
  });

  it('updates an existing reply in place', () => {
    const rows = withAttendance([{ user: 'u1', status: 'invited', respondedAt: null }], 'u1', 'going', NOW);
    expect(rows).toEqual([{ user: 'u1', status: 'going', respondedAt: NOW }]);
  });

  it('matches populated users by id', () => {
    const rows = withAttendance([{ user: { _id: 'u1', name: 'Declan' }, status: 'going' }], 'u1', 'declined', NOW);
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe('declined');
  });
});

describe('withoutAttendance', () => {
  it('drops only that person', () => {
    expect(withoutAttendance([{ user: 'u1' }, { user: 'u2' }], 'u1')).toEqual([{ user: 'u2' }]);
  });
});

describe('finishedEventFilter', () => {
  it('matches events past their end, or undated-end events before today', () => {
    const f = finishedEventFilter(NOW);
    expect(f.type).toBe('event');
    expect(f.$or[0]).toEqual({ endsAt: { $lt: NOW } });
    expect(f.$or[1].endsAt).toBeNull();
    expect(f.$or[1].deadline.$lt.getTime()).toBeLessThanOrEqual(NOW.getTime());
  });
});

describe('visibleTaskFilter', () => {
  it('hides other people’s private rows', () => {
    expect(visibleTaskFilter('me')).toEqual({ $or: [{ isPrivate: { $ne: true } }, { owner: 'me' }] });
  });
});
