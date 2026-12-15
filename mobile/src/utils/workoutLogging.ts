import type { Task } from '@indy-kitty/shared';

/**
 * The exercise to record in the workout summary for a given slot. When the user
 * swapped the programmed exercise for a substitute, the summary should show the
 * substitute's name/description — but keep the original slot's `_id` so set
 * logging and the summary's de-duplication (keyed on `_id`) stay consistent.
 */
export function resolveLoggedExercise(exercise: Task, substitute?: Task | null): Task {
  if (!substitute) return exercise;
  return { ...exercise, title: substitute.title, description: substitute.description };
}

/**
 * The `substitutedExerciseId` to attach to a set log for a programmed slot:
 * the substitute's id when the athlete swapped it, otherwise `null` (no swap).
 * `null` clears any prior swap on the log; used by both the single-exercise and
 * superset players so their offline queue entries attribute swaps consistently.
 */
export function substituteIdFor(
  substitutions: Record<string, Task>,
  exerciseId: string,
): string | null {
  return substitutions[exerciseId]?._id ?? null;
}
