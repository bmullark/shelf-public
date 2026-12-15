const { buildClientProgress, weekStart, epley } = require('./clientProgress');

const now = new Date('2026-11-18T12:00:00Z'); // a Wednesday

const session = (id, startTime, extra = {}) => ({ _id: id, startTime, status: 'completed', ...extra });
const log = (sessionId, title, sets, substitute) => ({
  workoutSession: sessionId,
  exercise: { _id: `ex-${title}`, title },
  substitutedExercise: substitute ? { _id: 'sub', title: substitute } : null,
  sets,
});

describe('clientProgress', () => {
  it('computes Monday-based UTC week starts', () => {
    expect(weekStart(now).toISOString()).toBe('2026-11-16T00:00:00.000Z');
  });

  it('estimates e1RM with Epley', () => {
    expect(epley(100, 5)).toBeCloseTo(116.67, 1);
    expect(epley(100, 0)).toBe(0);
  });

  const sessions = [
    session('s1', '2026-11-03T10:00:00Z', { overallRPE: 7 }),
    session('s2', '2026-11-17T10:00:00Z', { overallRPE: 9 }),
    session('s3', '2026-11-18T08:00:00Z', { status: 'abandoned' }),
  ];
  const logs = [
    log('s1', 'Back Squat', [{ weight: 100, reps: 5 }, { weight: 105, reps: 3 }]),
    log('s2', 'Back Squat', [{ weight: 110, reps: 5, completed: true }]),
    log('s2', 'Bench Press', [{ weight: 60, reps: 8 }], 'DB Press'),
    log('s2', 'Hop', [{ completed: false }]),
  ];
  const progress = buildClientProgress({ sessions, logs, weeks: 4, now });

  it('summarises completed sessions only', () => {
    expect(progress.summary).toMatchObject({
      completedSessions: 2,
      sessionsLast30Days: 2,
      lastSessionAt: '2026-11-17T10:00:00.000Z',
      averageRpe: 8,
      totalVolume: 100 * 5 + 105 * 3 + 110 * 5 + 60 * 8,
    });
  });

  it('buckets sessions and volume into the trailing weeks', () => {
    expect(progress.weekly.map((w) => w.sessions)).toEqual([0, 1, 0, 1]);
    expect(progress.weekly[3]).toMatchObject({ weekStart: '2026-11-16T00:00:00.000Z', volume: 550 + 480 });
  });

  it('builds per-exercise series in date order, attributing swaps to the substitute', () => {
    const squat = progress.exercises.find((e) => e.name === 'Back Squat');
    expect(squat.points.map((p) => p.topWeight)).toEqual([105, 110]);
    expect(squat.points.map((p) => p.topReps)).toEqual([3, 5]);
    expect(squat.points[0].volume).toBe(815);
    expect(progress.exercises.find((e) => e.name === 'DB Press')).toBeTruthy();
    expect(progress.exercises.find((e) => e.name === 'Bench Press')).toBeUndefined();
  });

  it('ignores logs with no performed sets', () => {
    expect(progress.exercises.find((e) => e.name === 'Hop')).toBeUndefined();
  });
});
