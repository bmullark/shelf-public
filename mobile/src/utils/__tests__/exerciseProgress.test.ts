import type { ExerciseLog, ExerciseSet } from '@indy-kitty/shared';
import { completedCount, describeSet, progressPoints, sessionStats, topSet, weightTrend } from '../exerciseProgress';

const set = (weight: number | undefined, reps: number, rpe?: number, completed = true): ExerciseSet =>
  ({ setNumber: 1, weight, reps, rpe, completed, timestamp: '' }) as ExerciseSet;
const log = (createdAt: string, sets: ExerciseSet[], skipped = false) => ({ createdAt, sets, skipped }) as ExerciseLog;

describe('exerciseProgress', () => {
  it('picks the heaviest set, more reps on a tie', () => {
    expect(topSet([set(40, 8), set(42.5, 6), set(42.5, 7)])).toMatchObject({ weight: 42.5, reps: 7 });
    expect(topSet([])).toBeNull();
  });

  it('builds oldest-first points from completed sets only', () => {
    const points = progressPoints([
      log('2026-11-20', [set(45, 6, 8), set(50, 3, undefined, false)]),
      log('2026-11-10', [set(40, 8), set(40, 7, 9)]),
      log('2026-11-15', [], true),
    ]);
    expect(points).toEqual([
      { date: '2026-11-10', weight: 40, reps: 8, rpe: 9 },
      { date: '2026-11-20', weight: 45, reps: 6, rpe: 8 },
    ]);
  });

  it('describes the trend and single sets', () => {
    expect(weightTrend([{ date: 'a', weight: 40, reps: 8, rpe: null }, { date: 'b', weight: 45, reps: 8, rpe: null }])).toBe('+13% over 2 sessions');
    expect(weightTrend([{ date: 'a', weight: 0, reps: 8, rpe: null }, { date: 'b', weight: 0, reps: 9, rpe: null }])).toBeNull();
    expect(describeSet(set(42.5, 8, 7), 'kg')).toBe('42.5 kg × 8 @ RPE 7');
    expect(describeSet(set(undefined, 12), 'kg')).toBe('12');
  });

  it('counts exercises with a completed set', () => {
    expect(completedCount([log('x', [set(40, 8)]), log('x', [set(40, 8, undefined, false)]), log('x', [set(1, 1)], true)])).toBe(1);
  });
});

describe('sessionStats', () => {
  it('summarises duration, exercises, sets and volume', () => {
    const logs = [log('x', [set(40, 10), set(40, 8)]), log('x', [set(undefined, 12, undefined, false)])];
    expect(sessionStats(logs, 5, 48, 'kg')).toEqual([
      { label: 'Duration', value: '48 min' },
      { label: 'Exercises', value: '1/5' },
      { label: 'Sets', value: '2' },
      { label: 'Volume', value: '720 kg' },
    ]);
  });

  it('omits duration and volume when unknown', () => {
    expect(sessionStats([log('x', [set(undefined, 12)])], 0, undefined, 'kg').map((s) => s.label)).toEqual(['Exercises', 'Sets']);
  });
});
