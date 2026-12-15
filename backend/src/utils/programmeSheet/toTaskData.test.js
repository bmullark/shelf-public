const { exerciseWorkoutMetadata, sessionWorkoutMetadata, bankExerciseData } = require('./toTaskData');

const mainExercise = {
  name: 'DB Bench press',
  section: 'main',
  exerciseId: 'B2',
  setGroup: 'B',
  sets: 3,
  reps: '12/10/8',
  tempo: '4011',
  tempoBreakdown: { eccentric: 4, bottomPause: 0, concentric: 1, topPause: 1 },
  rest: '60"',
  restSeconds: 60,
  rpe: '8/9/10',
  perSet: [{ reps: '12', tempo: '4011', rpe: '8' }],
  notes: ['4s down'],
  videoUrl: 'https://yt/x',
  equipment: 'dumbbell',
  isTimed: false,
};

describe('toTaskData', () => {
  it('maps the main section to the player "exercise" type with string sets', () => {
    const w = exerciseWorkoutMetadata(mainExercise);
    expect(w).toMatchObject({
      type: 'exercise',
      setGroup: 'B',
      exerciseId: 'B2',
      sets: '3',
      reps: '12/10/8',
      restSeconds: 60,
      rpe: '8/9/10',
      videoUrl: 'https://yt/x',
    });
    expect(w.perSet).toHaveLength(1);
  });

  it('omits empty optional fields', () => {
    const w = exerciseWorkoutMetadata({
      ...mainExercise,
      section: 'warmup',
      setGroup: null,
      tempo: null,
      tempoBreakdown: null,
      rest: null,
      restSeconds: null,
      rpe: null,
      perSet: [],
      videoUrl: null,
      equipment: null,
    });
    expect(w.type).toBe('warmup');
    for (const key of ['setGroup', 'tempo', 'restSeconds', 'rpe', 'perSet', 'videoUrl', 'equipment']) {
      expect(w).not.toHaveProperty(key);
    }
  });

  it('counts sections for the session parent', () => {
    const session = {
      title: 'Day 1',
      exercises: [{ section: 'warmup' }, { section: 'main' }, { section: 'main' }, { section: 'cooldown' }],
    };
    expect(sessionWorkoutMetadata(session, 'Knee')).toEqual({
      phase: 'Knee',
      day: 'Day 1',
      warmupCount: 1,
      setCount: 2,
      totalExercises: 4,
    });
  });

  it('builds a bank template with structured equipment, muscle groups and video', () => {
    const data = bankExerciseData(mainExercise, ['chest']);
    expect(data).toMatchObject({ title: 'DB Bench press', isTemplate: true });
    expect(data.metadata.workout).toEqual({ equipment: 'dumbbell', muscleGroups: ['chest'], videoUrl: 'https://yt/x' });
  });
});
