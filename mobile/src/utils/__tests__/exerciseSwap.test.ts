import type { ExerciseLog } from '@indy-kitty/shared';
import { getSwapContext } from '../exerciseSwap';

const log = (over: Partial<ExerciseLog>): ExerciseLog => ({ _id: 'l', sets: [], ...over } as ExerciseLog);

describe('getSwapContext', () => {
  it('returns null for an ordinary session (no substitution)', () => {
    expect(getSwapContext(log({ exercise: 'A' }), 'A')).toBeNull();
  });

  it('flags "swapped-to" when viewing the prescribed exercise that was swapped away', () => {
    const entry = log({ exercise: 'A', substitutedExercise: { _id: 'B', title: 'Leg Press' } });
    expect(getSwapContext(entry, 'A')).toEqual({ kind: 'swapped-to', name: 'Leg Press' });
  });

  it('flags "substitute-for" when viewing the exercise that stood in for another', () => {
    const entry = log({ exercise: { _id: 'A', title: 'Back Squat' }, substitutedExercise: { _id: 'B', title: 'Leg Press' } });
    expect(getSwapContext(entry, 'B')).toEqual({ kind: 'substitute-for', name: 'Back Squat' });
  });

  it('falls back to a generic name when the ref is unpopulated', () => {
    expect(getSwapContext(log({ exercise: 'A', substitutedExercise: 'B' }), 'A')).toEqual({
      kind: 'swapped-to',
      name: 'another exercise',
    });
  });

  it('handles raw-string refs on both sides', () => {
    // Viewing B, which was the substitute for A (both raw ids)
    expect(getSwapContext(log({ exercise: 'A', substitutedExercise: 'B' }), 'B')).toEqual({
      kind: 'substitute-for',
      name: 'another exercise',
    });
  });
});
