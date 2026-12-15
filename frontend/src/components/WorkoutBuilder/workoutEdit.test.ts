import {
  buildWorkoutPayload,
  parseWorkoutSections,
  diffWorkoutTasks,
  flattenExercises,
  nextSetGroupLetter,
  buildDayExercisePayload,
  type ExerciseDraft,
  type WorkoutBuilderState,
} from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';

const taskWithGroup = (letter?: string): Task =>
  ({ _id: Math.random().toString(36).slice(2), title: 'E', metadata: letter ? { workout: { setGroup: letter } } : {} } as Task);

const draft = (over: Partial<ExerciseDraft>): ExerciseDraft => ({
  id: Math.random().toString(36).slice(2),
  exerciseTemplateId: 'tmpl',
  exerciseName: 'Exercise',
  sets: 3,
  reps: '10',
  rest: 90,
  rpe: 7,
  isSuperset: false,
  ...over,
});

const state = (): WorkoutBuilderState => ({
  name: 'Upper Body',
  description: '',
  workoutType: 'standard',
  circuitRounds: 3,
  restBetweenRounds: 60,
  sections: [
    { type: 'warmup', exercises: [draft({ exerciseName: 'Jumping Jacks', sets: 1, reps: '30' })] },
    {
      type: 'main',
      exercises: [
        draft({ exerciseName: 'Bench', isSuperset: true, supersetGroup: 1, sets: 4, reps: '8-12', rest: 120, rpe: 8 }),
        draft({ exerciseName: 'Row', isSuperset: true, supersetGroup: 1 }),
        draft({ exerciseName: 'Curl' }),
      ],
    },
    { type: 'cooldown', exercises: [draft({ exerciseName: 'Stretch' })] },
  ],
});

/** Simulate persisted child Tasks from a builder state (as the backend would store them). */
const persist = (s: WorkoutBuilderState): Task[] =>
  buildWorkoutPayload(s).exercises.map(
    (ex, i) => ({ _id: `task-${i}`, title: ex.title, type: ex.type, state: ex.state, metadata: ex.metadata } as Task)
  );

describe('parseWorkoutSections (build → persist → parse round-trip)', () => {
  const sections = parseWorkoutSections(persist(state()));
  const byType = (t: string) => sections.find((s) => s.type === t)!;

  it('places exercises back into the correct sections', () => {
    expect(byType('warmup').exercises.map((e) => e.exerciseName)).toEqual(['Jumping Jacks']);
    expect(byType('main').exercises.map((e) => e.exerciseName)).toEqual(['Bench', 'Row', 'Curl']);
    expect(byType('cooldown').exercises.map((e) => e.exerciseName)).toEqual(['Stretch']);
  });

  it('reconstructs superset membership from shared setGroup letters', () => {
    const main = byType('main').exercises;
    expect(main[0].isSuperset).toBe(true);
    expect(main[1].isSuperset).toBe(true);
    expect(main[0].supersetGroup).toBe(main[1].supersetGroup);
    expect(main[2].isSuperset).toBe(false);
  });

  it('preserves numeric params', () => {
    const bench = byType('main').exercises[0];
    expect(bench.sets).toBe(4);
    expect(bench.reps).toBe('8-12');
    expect(bench.rest).toBe(120);
    expect(bench.rpe).toBe(8);
  });

  it('carries the source Task _id as the draft id', () => {
    expect(byType('warmup').exercises[0].id).toBe('task-0');
  });
});

describe('diffWorkoutTasks', () => {
  it('classifies kept (updated), added, and removed exercises', () => {
    const existing = persist(state());
    // existing order: warmup(task-0), main Bench(task-1), Row(task-2), Curl(task-3), cooldown(task-4)
    const edited: WorkoutBuilderState = {
      ...state(),
      sections: [
        { type: 'warmup', exercises: [draft({ id: 'task-0', exerciseName: 'Jumping Jacks', reps: '20' })] },
        {
          type: 'main',
          exercises: [
            draft({ id: 'task-1', exerciseName: 'Bench' }),
            draft({ id: 'new-1', exerciseName: 'Fly' }), // added
            // task-2 (Row) removed
            draft({ id: 'task-3', exerciseName: 'Curl' }),
          ],
        },
        { type: 'cooldown', exercises: [draft({ id: 'task-4', exerciseName: 'Stretch' })] },
      ],
    };

    const diff = diffWorkoutTasks(existing, edited);
    expect(diff.toCreate.map((e) => e.title)).toEqual(['Fly']);
    expect(diff.toUpdate.map((u) => u.id).sort()).toEqual(['task-0', 'task-1', 'task-3', 'task-4']);
    expect(diff.toDeleteIds).toEqual(['task-2']);
  });

  it('carries canonical metadata on updates', () => {
    const existing = persist(state());
    const edited = state();
    edited.sections[0].exercises[0].id = 'task-0';
    edited.sections[0].exercises[0].reps = '15';
    const diff = diffWorkoutTasks(existing, edited);
    const warmupUpdate = diff.toUpdate.find((u) => u.id === 'task-0');
    expect(warmupUpdate?.data.metadata.workout.reps).toBe('15');
    expect(warmupUpdate?.data.metadata.workout.type).toBe('warmup');
  });
});

describe('flattenExercises', () => {
  it('flattens in warmup → main → cooldown order', () => {
    expect(flattenExercises(state()).map((e) => e.exerciseName)).toEqual([
      'Jumping Jacks',
      'Bench',
      'Row',
      'Curl',
      'Stretch',
    ]);
  });
});

describe('nextSetGroupLetter', () => {
  it('returns A when the day has no exercises', () => {
    expect(nextSetGroupLetter([])).toBe('A');
  });

  it('returns the letter after the highest existing single-letter group', () => {
    expect(nextSetGroupLetter([taskWithGroup('A'), taskWithGroup('C'), taskWithGroup('B')])).toBe('D');
  });

  it('ignores exercises without a set group', () => {
    expect(nextSetGroupLetter([taskWithGroup('A'), taskWithGroup(undefined)])).toBe('B');
  });
});

describe('buildDayExercisePayload', () => {
  it('produces canonical player metadata with the next set group and section type', () => {
    const payload = buildDayExercisePayload('main', [taskWithGroup('A')], { _id: 'tmpl-9', title: 'Leg Press' });
    expect(payload.title).toBe('Leg Press');
    expect(payload.type).toBe('tmpl-9');
    expect(payload.state).toBe('todo');
    expect(payload.metadata.workout).toMatchObject({
      type: 'exercise', // main → 'exercise' player bucket
      setGroup: 'B',
      exerciseId: 'B1',
      sets: '3',
      reps: '10',
      restSeconds: 90,
    });
  });

  it('maps warmup/cooldown sections to their metadata types', () => {
    expect(buildDayExercisePayload('warmup', [], { _id: 't', title: 'x' }).metadata.workout.type).toBe('warmup');
    expect(buildDayExercisePayload('cooldown', [], { _id: 't', title: 'x' }).metadata.workout.type).toBe('cooldown');
  });
});
