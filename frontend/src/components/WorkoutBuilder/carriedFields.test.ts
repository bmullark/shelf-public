import { parseWorkoutSections, buildWorkoutPayload, type WorkoutBuilderState } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';

const imported: Task = {
  _id: 'ex1',
  title: 'DB Incline bench press',
  metadata: {
    workout: {
      type: 'exercise',
      setGroup: 'B',
      exerciseId: 'B2',
      sets: '3',
      reps: '12/10/8',
      rpe: '8/9/10',
      rest: '60"',
      restSeconds: 60,
      tempo: '4011',
      tempoBreakdown: { eccentric: 4, bottomPause: 0, concentric: 1, topPause: 1 },
      videoUrl: 'https://youtu.be/x',
      perSet: [{ reps: '12', rpe: '8' }, { reps: '10', rpe: '9' }, { reps: '8', rpe: '10' }],
      equipment: 'dumbbell',
      notes: ['4s down', 'add weight'],
    },
  },
} as unknown as Task;

const stateFrom = (tasks: Task[]): WorkoutBuilderState => ({
  name: 'Day 2',
  description: '',
  workoutType: 'standard',
  circuitRounds: 3,
  restBetweenRounds: 60,
  sections: parseWorkoutSections(tasks),
});

const firstWorkout = (state: WorkoutBuilderState) => buildWorkoutPayload(state).exercises[0].metadata.workout;

describe('builder round-trip keeps fields it does not edit', () => {
  it('preserves video, per-set prescription, tempo and original labels when unchanged', () => {
    const w = firstWorkout(stateFrom([imported]));
    expect(w).toMatchObject({
      reps: '12/10/8',
      rpe: '8/9/10',
      rest: '60"',
      tempo: '4011',
      videoUrl: 'https://youtu.be/x',
      equipment: 'dumbbell',
      notes: ['4s down', 'add weight'],
    });
    expect(w.perSet).toHaveLength(3);
    expect(w.tempoBreakdown).toEqual({ eccentric: 4, bottomPause: 0, concentric: 1, topPause: 1 });
  });

  it('lets edited values win and drops labels that no longer match', () => {
    const state = stateFrom([imported]);
    const ex = state.sections.find((s) => s.type === 'main')!.exercises[0];
    ex.rpe = 7;
    ex.rest = 90;
    ex.tempo = '2010';
    const w = firstWorkout(state);
    expect(w.rpe).toBe('7');
    expect(w.rest).toBe('90');
    expect(w.restSeconds).toBe(90);
    expect(w.tempo).toBe('2010');
    expect(w.tempoBreakdown).toBeUndefined();
    expect(w.videoUrl).toBe('https://youtu.be/x');
  });
});
