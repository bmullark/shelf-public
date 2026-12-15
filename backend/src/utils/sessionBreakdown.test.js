const { buildSessionBreakdown } = require('./sessionBreakdown');

const ex = (id, title, type, setGroup, sortOrder) => ({
  _id: id,
  title,
  sortOrder,
  metadata: { workout: { type, setGroup, sets: '3', reps: '8', rpe: '8', restSeconds: 90 } },
});

const session = { _id: 's1', startTime: '2026-11-12T10:00:00Z', duration: 55, status: 'completed', overallRPE: 8 };
const exercises = [
  ex('b1', 'Row', 'exercise', 'B', 3),
  ex('a2', 'Hop', 'exercise', 'A', 2),
  ex('a1', 'Squat', 'exercise', 'A', 1),
  ex('w1', 'Bike', 'warmup', null, 0),
];
const set = (setNumber, weight, reps, completed = true) => ({ setNumber, weight, reps, completed });

describe('buildSessionBreakdown', () => {
  const logs = [
    { exercise: exercises[2], sets: [set(2, 60, 8), set(1, 50, 10), set(3, 70, 6, false)] },
    { exercise: exercises[1], skipped: true, skipReason: 'Knee', sets: [] },
    { exercise: exercises[0], substitutedExercise: { _id: 'x', title: 'Cable row' }, sets: [set(1, 30, 12)] },
  ];
  const result = buildSessionBreakdown({ session, exercises, logs });

  it('orders by section then sortOrder and labels superset groups', () => {
    expect(result.exercises.map((e) => `${e.label} ${e.name}`)).toEqual(['1 Bike', 'A1 Squat', 'A2 Hop', 'B1 Cable row']);
  });

  it('pairs prescription with performed sets and computes volume from completed sets only', () => {
    const squat = result.exercises[1];
    expect(squat.prescription).toMatchObject({ sets: '3', reps: '8', rpe: '8', restSeconds: 90 });
    expect(squat.sets.map((s) => s.setNumber)).toEqual([1, 2, 3]);
    expect(squat.volume).toBe(50 * 10 + 60 * 8);
    expect(squat.topWeight).toBe(60);
    expect(squat.status).toBe('done');
  });

  it('reports skipped, not-logged and swapped exercises', () => {
    expect(result.exercises[0].status).toBe('not_logged');
    expect(result.exercises[2]).toMatchObject({ status: 'skipped', skipReason: 'Knee' });
    expect(result.exercises[3]).toMatchObject({ name: 'Cable row', prescribedName: 'Row' });
  });

  it('totals the session', () => {
    expect(result.totals).toEqual({ volume: 1340, sets: 3, reps: 30, exercisesDone: 2, exercisesTotal: 4 });
    expect(result.session).toMatchObject({ _id: 's1', duration: 55, overallRPE: 8 });
  });

  it('keeps logs whose exercise is no longer in the session', () => {
    const orphan = { exercise: { _id: 'gone', title: 'Lunge', metadata: {} }, sets: [set(1, 20, 10)] };
    const r = buildSessionBreakdown({ session, exercises: [], logs: [orphan] });
    expect(r.exercises).toHaveLength(1);
    expect(r.exercises[0]).toMatchObject({ name: 'Lunge', status: 'done', volume: 200 });
  });
});
