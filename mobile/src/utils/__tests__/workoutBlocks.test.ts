import type { Task } from '@indy-kitty/shared';
import { buildBlocks, getExerciseMetadata } from '../workoutBlocks';
import { stepDuration } from '../../components/round-timer/roundTimerSteps';

const ex = (id: string, workout: Record<string, unknown> = {}) => ({ _id: id, title: id, metadata: { workout } }) as unknown as Task;

describe('buildBlocks', () => {
  it('groups consecutive set-group members into supersets, never warm-ups', () => {
    const blocks = buildBlocks([
      ex('w', { setGroup: 'A', type: 'warmup' }),
      ex('a1', { setGroup: 'A' }),
      ex('a2', { setGroup: 'A' }),
      ex('b1', { setGroup: 'B' }),
      ex('c'),
    ]);
    expect(blocks.map((b) => [b.kind, b.exercises.map((e) => e._id)])).toEqual([
      ['single', ['w']],
      ['superset', ['a1', 'a2']],
      ['single', ['b1']],
      ['single', ['c']],
    ]);
  });
});

describe('getExerciseMetadata', () => {
  it('treats "45s" reps as a timed set and defaults the rest', () => {
    expect(getExerciseMetadata(ex('p', { reps: '45s', sets: '3' }))).toEqual({ sets: 3, reps: '45s', duration: 45, restSeconds: 60 });
    expect(getExerciseMetadata(ex('s', { reps: '8', restSeconds: 90 }))).toMatchObject({ duration: undefined, restSeconds: 90 });
  });
});

describe('stepDuration', () => {
  it('uses finer steps for short intervals and clamps', () => {
    expect(stepDuration(20, 1, 0, 600)).toBe(25);
    expect(stepDuration(60, -1, 0, 600)).toBe(55);
    expect(stepDuration(60, 1, 0, 600)).toBe(75);
    expect(stepDuration(300, 1, 0, 600)).toBe(330);
    expect(stepDuration(300, -1, 0, 600)).toBe(285);
    expect(stepDuration(0, -1, 0, 600)).toBe(0);
    expect(stepDuration(600, 1, 0, 600)).toBe(600);
  });
});
