import type { ExerciseLog, Task, WorkoutDraft } from '@indy-kitty/shared';
import { hydrateWorkoutProgress } from '../hydrateWorkoutProgress';
import { localWorkoutSummary } from '../workoutSummary';
import { buildBlocks } from '../workoutBlocks';

const ex = (id: string, workout: Record<string, unknown> = {}): Task =>
  ({ _id: id, title: id.toUpperCase(), metadata: { workout: { sets: 3, reps: 8, ...workout } } }) as unknown as Task;

const log = (exerciseId: string, sets: Array<[number, number?, number?]>, extra: Partial<ExerciseLog> = {}): ExerciseLog =>
  ({
    _id: `log-${exerciseId}`,
    exercise: { _id: exerciseId, title: exerciseId },
    sets: sets.map(([setNumber, weight, reps]) => ({ setNumber, weight, reps, completed: true })),
    ...extra,
  }) as unknown as ExerciseLog;

const identity = (n: number) => n;
const squat = ex('squat');
const bench = ex('bench');
const a1 = ex('a1', { setGroup: 'A' });
const a2 = ex('a2', { setGroup: 'A' });
const blocks = buildBlocks([squat, bench, a1, a2]);

describe('hydrateWorkoutProgress', () => {
  it('starts fresh with nothing logged anywhere', () => {
    const r = hydrateWorkoutProgress({ programmeBlocks: blocks, logs: [], draft: null, toDisplayWeight: identity });
    expect(r.currentBlockIndex).toBe(0);
    expect(r.allBlockSets[0]).toHaveLength(3);
    expect(r.allBlockSets[0].every((row) => !row.weight && !row.reps)).toBe(true);
  });

  it('pre-fills rows from the server so the next entry becomes set 3, not set 1', () => {
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 100, 5], [2, 100, 5]])],
      draft: null,
      toDisplayWeight: identity,
    });
    expect(r.currentBlockIndex).toBe(0);
    expect(r.allBlockSets[0].slice(0, 2)).toEqual([
      { weight: '100', reps: '5', rpe: '' },
      { weight: '100', reps: '5', rpe: '' },
    ]);
    expect(r.allBlockSets[0][2]).toEqual({ weight: '', reps: '', rpe: '' });
  });

  it('opens on the first exercise that is not finished', () => {
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 100, 5], [2, 100, 5], [3, 100, 5]]), log('bench', [[1, 60, 8]])],
      draft: null,
      toDisplayWeight: identity,
    });
    expect(r.currentBlockIndex).toBe(1);
  });

  it('converts stored kg into the display unit', () => {
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 100, 5]])],
      draft: null,
      toDisplayWeight: (kg) => kg * 2.20462,
    });
    expect(r.allBlockSets[0][0].weight).toBe('220.5');
  });

  it('keeps rows typed offline over the server, and fills the rest from the server', () => {
    const draft: WorkoutDraft = {
      currentBlockIndex: 1,
      allBlockSets: { 0: [{ weight: '', reps: '', rpe: '' }, { weight: '105', reps: '4', rpe: '' }] },
    };
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 100, 5], [2, 100, 5]])],
      draft,
      toDisplayWeight: identity,
    });
    expect(r.currentBlockIndex).toBe(1);
    expect(r.allBlockSets[0][0].weight).toBe('100');
    expect(r.allBlockSets[0][1].weight).toBe('105');
  });

  it('works from the draft alone when offline', () => {
    const draft: WorkoutDraft = { currentBlockIndex: 1, skippedBlocks: [0], allBlockSets: { 1: [{ weight: '60', reps: '8', rpe: '' }] } };
    const r = hydrateWorkoutProgress({ programmeBlocks: blocks, logs: [], draft, toDisplayWeight: identity });
    expect(r.currentBlockIndex).toBe(1);
    expect(r.skippedBlocks).toEqual([0]);
    expect(r.allBlockSets[1][0].weight).toBe('60');
    expect(r.allBlockSets[1]).toHaveLength(3);
  });

  it('resumes a superset on the first round and exercise without a logged set', () => {
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('a1', [[1, 20, 10], [2, 20, 10]]), log('a2', [[1, 30, 10]])],
      draft: { currentBlockIndex: 2 },
      toDisplayWeight: identity,
    });
    const ss = r.supersetState[2];
    expect({ round: ss.round, pos: ss.pos }).toEqual({ round: 1, pos: 1 });
    expect(ss.logIds).toEqual({ a1: 'log-a1', a2: 'log-a2' });
    expect(ss.inputs['0:1']).toEqual({ weight: '20', reps: '10', rpe: '' });
    expect(ss.logged.a1.map((s) => s.setNumber)).toEqual([1, 2]);
  });

  it('restores exercises added mid-workout and swaps from the server', () => {
    const added = { _id: 'curl', title: 'Curl' };
    const swap = { _id: 'goblet', title: 'Goblet squat' };
    const r = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 40, 10]], { substitutedExercise: swap }), log('curl', [[1, 10, 12]], { exercise: added })],
      draft: null,
      toDisplayWeight: identity,
    });
    expect(r.extraExercises.map((e) => e._id)).toEqual(['curl']);
    expect(r.allBlockSets[3][0].weight).toBe('10');
    expect(r.substitutions.squat._id).toBe('goblet');
  });
});

describe('localWorkoutSummary', () => {
  it('lists every exercise with sets, singles and superset members, using swaps', () => {
    const progress = hydrateWorkoutProgress({
      programmeBlocks: blocks,
      logs: [log('squat', [[1, 100, 5]], { substitutedExercise: { _id: 'goblet', title: 'Goblet squat' } }), log('a1', [[1, 20, 10]])],
      draft: { allBlockSets: { 1: [{ weight: '60', reps: '8', rpe: '' }] } },
      toDisplayWeight: identity,
    });
    const summary = localWorkoutSummary({ blocks, ...progress, toStorageWeight: identity });
    expect(summary.map((s) => s.exercise.title)).toEqual(['Goblet squat', 'BENCH', 'A1']);
    expect(summary[1].sets).toEqual([{ setNumber: 1, weight: 60, reps: 8 }]);
  });
});
