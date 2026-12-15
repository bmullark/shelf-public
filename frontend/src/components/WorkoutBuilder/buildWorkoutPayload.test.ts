import { buildWorkoutPayload, setGroupLetter } from './buildWorkoutPayload';
import { buildWorkoutDayPayload } from '@indy-kitty/shared';
import type { ExerciseDraft, WorkoutBuilderState } from './types';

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

const baseState = (over: Partial<WorkoutBuilderState> = {}): WorkoutBuilderState => ({
  name: '  Upper Body  ',
  description: '',
  workoutType: 'standard',
  circuitRounds: 3,
  restBetweenRounds: 60,
  sections: [
    { type: 'warmup', exercises: [] },
    { type: 'main', exercises: [] },
    { type: 'cooldown', exercises: [] },
  ],
  ...over,
});

describe('setGroupLetter', () => {
  it('produces spreadsheet-style letters', () => {
    expect(setGroupLetter(0)).toBe('A');
    expect(setGroupLetter(25)).toBe('Z');
    expect(setGroupLetter(26)).toBe('AA');
  });
});

describe('buildWorkoutPayload', () => {
  it('creates a trimmed workout list', () => {
    const { list } = buildWorkoutPayload(baseState());
    expect(list.name).toBe('Upper Body');
    expect(list.type).toBe('workout');
    expect(list.settings).toBeUndefined();
  });

  it('emits the template id as type when present', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [] },
        { type: 'main', exercises: [draft({ exerciseTemplateId: 'abc123' })] },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const { exercises } = buildWorkoutPayload(state);
    expect(exercises[0].type).toBe('abc123');
  });

  it('omits type when the exercise has no template ref (avoids backend isMongoId 400)', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [] },
        { type: 'main', exercises: [draft({ exerciseTemplateId: '' })] },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const { exercises } = buildWorkoutPayload(state);
    expect('type' in exercises[0]).toBe(false);
  });

  it('maps the main section to metadata type "exercise" (player main bucket)', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [draft({ exerciseName: 'Jumping Jacks' })] },
        { type: 'main', exercises: [draft({ exerciseName: 'Bench Press' })] },
        { type: 'cooldown', exercises: [draft({ exerciseName: 'Stretch' })] },
      ],
    });
    const { exercises } = buildWorkoutPayload(state);
    expect(exercises.map((e) => e.metadata.workout.type)).toEqual([
      'warmup',
      'exercise',
      'cooldown',
    ]);
  });

  it('emits string set/rep/rpe/rest params plus numeric restSeconds', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [] },
        { type: 'main', exercises: [draft({ sets: 4, reps: '8-12', rpe: 8, rest: 120 })] },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const { workout } = buildWorkoutPayload(state).exercises[0].metadata;
    expect(workout.sets).toBe('4');
    expect(workout.reps).toBe('8-12');
    expect(workout.rpe).toBe('8');
    expect(workout.rest).toBe('120');
    expect(workout.restSeconds).toBe(120);
  });

  it('assigns ascending set-group letters across sections and shares a letter within a superset', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [draft({ exerciseName: 'W1' })] },
        {
          type: 'main',
          exercises: [
            draft({ exerciseName: 'A1', isSuperset: true, supersetGroup: 1 }),
            draft({ exerciseName: 'A2', isSuperset: true, supersetGroup: 1 }),
            draft({ exerciseName: 'Solo' }),
          ],
        },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const { exercises } = buildWorkoutPayload(state);
    const codes = exercises.map((e) => e.metadata.workout.exerciseId);
    const groups = exercises.map((e) => e.metadata.workout.setGroup);
    // warmup=A, superset pair share B (B1,B2), solo=C
    expect(groups).toEqual(['A', 'B', 'B', 'C']);
    expect(codes).toEqual(['A1', 'B1', 'B2', 'C1']);
  });

  it('adds circuit fields and list settings for circuit workouts', () => {
    const state = baseState({
      workoutType: 'circuit',
      circuitRounds: 5,
      restBetweenRounds: 45,
      sections: [
        { type: 'warmup', exercises: [] },
        { type: 'main', exercises: [draft({ duration: 40 })] },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const payload = buildWorkoutPayload(state);
    expect(payload.list.settings).toEqual({
      workout: { workoutType: 'circuit', circuitRounds: 5, restBetweenRounds: 45 },
    });
    const { workout } = payload.exercises[0].metadata;
    expect(workout.isTimed).toBe(true);
    expect(workout.durationString).toBe('40s');
  });

  it('maps notes to an array and omits empty notes', () => {
    const state = baseState({
      sections: [
        { type: 'warmup', exercises: [] },
        {
          type: 'main',
          exercises: [
            draft({ exerciseName: 'WithNotes', notes: '  keep chest up  ' }),
            draft({ exerciseName: 'NoNotes', notes: '   ' }),
          ],
        },
        { type: 'cooldown', exercises: [] },
      ],
    });
    const [withNotes, noNotes] = buildWorkoutPayload(state).exercises;
    expect(withNotes.metadata.workout.notes).toEqual(['keep chest up']);
    expect(noNotes.metadata.workout.notes).toBeUndefined();
  });

  it('skips empty sections entirely', () => {
    const { exercises } = buildWorkoutPayload(baseState());
    expect(exercises).toEqual([]);
  });
});

describe('buildWorkoutDayPayload', () => {
  it('builds a trimmed day task carrying section counts', () => {
    const state = baseState({
      description: '  push day  ',
      sections: [
        { type: 'warmup', exercises: [draft({}), draft({})] },
        { type: 'main', exercises: [draft({}), draft({}), draft({})] },
        { type: 'cooldown', exercises: [draft({})] },
      ],
    });
    const day = buildWorkoutDayPayload(state);
    expect(day.title).toBe('Upper Body');
    expect(day.description).toBe('push day');
    expect(day.state).toBe('todo');
    expect(day.metadata.workout).toEqual({ warmupCount: 2, setCount: 3, totalExercises: 6 });
    // the day is a plan container, not an exercise — no `type` bucket
    expect(day.metadata.workout.type).toBeUndefined();
  });

  it('omits an empty description', () => {
    const day = buildWorkoutDayPayload(baseState());
    expect(day.description).toBeUndefined();
    expect(day.metadata.workout.totalExercises).toBe(0);
  });
});
