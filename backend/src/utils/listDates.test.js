const { listDatesError, overlapQuery } = require('./listDates');

describe('listDatesError', () => {
  it('allows no end', () => {
    expect(listDatesError('2026-12-05T08:00:00Z', null)).toBeNull();
  });

  it('requires a start for an end', () => {
    expect(listDatesError(null, '2026-12-07T18:00:00Z')).toMatch(/start/);
  });

  it('rejects an end before the start', () => {
    expect(listDatesError('2026-12-07T08:00:00Z', '2026-12-05T08:00:00Z')).toMatch(/after/);
    expect(listDatesError('2026-12-05T08:00:00Z', '2026-12-07T18:00:00Z')).toBeNull();
  });
});

describe('overlapQuery', () => {
  it('matches lists starting in the window or running into it', () => {
    const from = new Date('2026-12-01');
    const to = new Date('2026-12-31');
    expect(overlapQuery(from, to)).toEqual({
      deadline: { $ne: null, $lte: to },
      $or: [{ deadline: { $gte: from } }, { endsAt: { $gte: from } }],
    });
  });
});
