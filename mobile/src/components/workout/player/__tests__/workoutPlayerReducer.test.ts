import type { Task } from '@indy-kitty/shared';
import { allBlocksOf, workoutPlayerReducer, type WorkoutPlayerState } from '../workoutPlayerReducer';
import { buildBlocks } from '../../../../utils/workoutBlocks';

const ex = (id: string) => ({ _id: id, title: id, metadata: { workout: { sets: 3 } } }) as unknown as Task;
const row = (weight = '', reps = '') => ({ weight, reps, rpe: '' });

const base: WorkoutPlayerState = {
  extraExercises: [],
  currentBlockIndex: 0,
  allBlockSets: { 0: [row('100', '5'), row(), row()] },
  supersetState: {},
  skippedBlocks: [],
  substitutions: {},
};

describe('workoutPlayerReducer', () => {
  it('edits one row without touching logged ones', () => {
    const next = workoutPlayerReducer(base, { type: 'updateRow', block: 0, row: 1, patch: { weight: '105' } });
    expect(next.allBlockSets[0][0]).toEqual(row('100', '5'));
    expect(next.allBlockSets[0][1].weight).toBe('105');
  });

  it('ignores a row that does not exist', () => {
    expect(workoutPlayerReducer(base, { type: 'updateRow', block: 0, row: 9, patch: { weight: '1' } })).toBe(base);
  });

  it('adds an exercise as a new block after the programme and moves to it', () => {
    const curl = ex('curl');
    const next = workoutPlayerReducer(base, { type: 'addExercise', exercise: curl, rows: 3, programmeBlockCount: 2 });
    expect(next.currentBlockIndex).toBe(2);
    expect(next.allBlockSets[2]).toHaveLength(3);
    expect(allBlocksOf(buildBlocks([ex('a'), ex('b')]), next).map((b) => b.exercises[0]._id)).toEqual(['a', 'b', 'curl']);
  });

  it('records skips once and swaps / reverts', () => {
    const skipped = workoutPlayerReducer(workoutPlayerReducer(base, { type: 'skip', block: 0 }), { type: 'skip', block: 0 });
    expect(skipped.skippedBlocks).toEqual([0]);
    const swapped = workoutPlayerReducer(base, { type: 'setSubstitution', exerciseId: 'squat', exercise: ex('goblet') });
    expect(swapped.substitutions.squat._id).toBe('goblet');
    const reverted = workoutPlayerReducer(swapped, { type: 'setSubstitution', exerciseId: 'squat', exercise: null });
    expect(reverted.substitutions).toEqual({});
  });

  it('never moves before the first block', () => {
    expect(workoutPlayerReducer(base, { type: 'goTo', index: -1 }).currentBlockIndex).toBe(0);
  });
});
