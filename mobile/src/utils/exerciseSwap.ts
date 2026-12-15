import { exerciseRefId, exerciseRefTitle, type ExerciseLog } from '@indy-kitty/shared';

export type SwapContext = { kind: 'swapped-to' | 'substitute-for'; name: string };

/**
 * How a history log relates to the exercise being viewed:
 * - `swapped-to`     — this exercise was prescribed but swapped out; the logged
 *   sets belong to the substitute named here.
 * - `substitute-for` — this exercise stood in for another prescribed movement.
 *
 * Returns `null` for an ordinary (non-swapped) session. Both exercise refs may be
 * raw ids or populated `{ _id, title }` objects, so it leans on the shared ref
 * helpers.
 */
export function getSwapContext(log: ExerciseLog, exerciseId: string): SwapContext | null {
  const subId = exerciseRefId(log.substitutedExercise);
  if (!subId) return null;
  const prescribedId = exerciseRefId(log.exercise);
  if (subId !== exerciseId) {
    return { kind: 'swapped-to', name: exerciseRefTitle(log.substitutedExercise) || 'another exercise' };
  }
  if (prescribedId && prescribedId !== exerciseId) {
    return { kind: 'substitute-for', name: exerciseRefTitle(log.exercise) || 'another exercise' };
  }
  return null;
}
