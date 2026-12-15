const {
  PROGRAMME,
  SHOWCASE_EMAILS,
  dayAt,
  dateKey,
  weekStart,
  workoutHistory,
  loggedSets,
} = require('./data');

const NOW = new Date('2026-12-02T15:30:00Z'); // a Wednesday

describe('showcase data', () => {
  it('uses only example.com addresses', () => {
    expect(SHOWCASE_EMAILS.every((e) => e.endsWith('@example.com'))).toBe(true);
  });

  it('computes day offsets from UTC midnight', () => {
    expect(dayAt(NOW, 1, 7, 30).toISOString()).toBe('2026-12-03T07:30:00.000Z');
    expect(dateKey(dayAt(NOW, -2))).toBe('2026-11-30');
    expect(weekStart(NOW).toISOString()).toBe('2026-11-30T00:00:00.000Z');
  });

  it('builds a rotating history ending two days ago, so session C is next', () => {
    const history = workoutHistory(NOW);
    expect(history.map((h) => h.sessionIndex)).toEqual([0, 1, 2, 0, 1]);
    expect(history.map((h) => h.occurrence)).toEqual([0, 0, 0, 1, 1]);
    expect(dateKey(history[history.length - 1].startTime)).toBe('2026-11-30');
    expect(history.every((h) => h.startTime < NOW)).toBe(true);
  });

  it('logs every set, progressing weight on repeat sessions', () => {
    const squat = PROGRAMME.sessions[0].exercises[0];
    const first = loggedSets(squat, 0);
    const second = loggedSets(squat, 1);
    expect(first).toHaveLength(3);
    expect(first.map((s) => s.setNumber)).toEqual([1, 2, 3]);
    expect(first.every((s) => s.completed)).toBe(true);
    expect(second[0].weight).toBe(first[0].weight + 2.5);
  });

  it('keeps timed and bodyweight exercises without a weight', () => {
    const plank = PROGRAMME.sessions[0].exercises.find((e) => e.title === 'Plank');
    const sets = loggedSets(plank, 0);
    expect(sets.every((s) => s.reps === 40 && s.weight === undefined)).toBe(true);
  });

  it('pairs supersets within a session', () => {
    for (const session of PROGRAMME.sessions) {
      const groups = session.exercises.filter((e) => e.setGroup).map((e) => e.setGroup);
      for (const g of new Set(groups)) expect(groups.filter((x) => x === g).length).toBe(2);
    }
  });
});
