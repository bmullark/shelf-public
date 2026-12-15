import { buildSwappedExercisePayload } from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';

const existing: Task = {
  _id: 'task-1',
  title: 'Back Squat',
  description: 'Old squat cues',
  metadata: {
    workout: {
      type: 'exercise',
      setGroup: 'B',
      exerciseId: 'B1',
      sets: '4',
      reps: '6',
      rpe: '8',
      rest: '120',
      restSeconds: 120,
      tempo: '3010',
      videoUrl: 'https://old.example/squat',
      notes: ['old note'],
    },
  },
} as unknown as Task;

const template: Task = {
  _id: 'tmpl-9',
  title: 'Leg Press',
  description: 'Leg press. Equipment: machine.',
  metadata: {
    workout: {
      muscleGroups: ['quads', 'glutes'],
      equipment: 'machine',
      videoUrl: 'https://new.example/legpress',
    },
  },
} as unknown as Task;

describe('buildSwappedExercisePayload', () => {
  it('adopts the new movement identity (title, template ref, description)', () => {
    const data = buildSwappedExercisePayload(existing, template);
    expect(data.title).toBe('Leg Press');
    expect(data.type).toBe('tmpl-9');
    expect(data.description).toBe('Leg press. Equipment: machine.');
  });

  it('preserves the prescription and slot from the existing exercise', () => {
    const { workout } = buildSwappedExercisePayload(existing, template).metadata;
    expect(workout.type).toBe('exercise');
    expect(workout.setGroup).toBe('B');
    expect(workout.exerciseId).toBe('B1');
    expect(workout.sets).toBe('4');
    expect(workout.reps).toBe('6');
    expect(workout.rpe).toBe('8');
    expect(workout.rest).toBe('120');
    expect(workout.restSeconds).toBe(120);
    expect(workout.tempo).toBe('3010');
  });

  it('refreshes movement descriptive fields from the template (not the old movement)', () => {
    const { workout } = buildSwappedExercisePayload(existing, template).metadata;
    expect(workout.muscleGroups).toEqual(['quads', 'glutes']);
    expect(workout.equipment).toBe('machine');
    expect(workout.videoUrl).toBe('https://new.example/legpress');
    // Old movement's notes must not carry over when the template has none.
    expect(workout.notes).toBeUndefined();
  });

  it('omits the template ref when the template has no id and clears description', () => {
    const noIdTemplate = { title: 'Bodyweight Squat', metadata: {} } as unknown as Task;
    const data = buildSwappedExercisePayload(existing, noIdTemplate);
    expect(data.type).toBeUndefined();
    expect(data.description).toBe('');
    expect(data.metadata.workout.setGroup).toBe('B'); // slot still preserved
  });
});
