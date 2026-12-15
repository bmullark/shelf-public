import type { ExerciseDraft } from '@indy-kitty/shared';

/** Whether each exercise is linked (same superset) to the one after it. */
export function supersetLinks(exercises: ExerciseDraft[]): boolean[] {
  return exercises.map((ex, i) => {
    const next = exercises[i + 1];
    return Boolean(
      next &&
        ex.isSuperset &&
        next.isSuperset &&
        ex.supersetGroup !== undefined &&
        ex.supersetGroup === next.supersetGroup
    );
  });
}

/**
 * Rebuilds superset groups from "linked to next" flags so a group is always a
 * consecutive run of 2+ exercises with its own number. Keeps `buildWorkoutPayload`
 * from giving one letter to members that a drag has separated.
 */
export function applySupersetLinks(exercises: ExerciseDraft[], links: boolean[]): ExerciseDraft[] {
  let group = 0;
  return exercises.map((ex, i) => {
    const linkedPrev = i > 0 && links[i - 1];
    const linkedNext = links[i] && i < exercises.length - 1;
    if (!linkedPrev && linkedNext) group += 1;
    if (linkedPrev || linkedNext) return { ...ex, isSuperset: true, supersetGroup: group };
    return { ...ex, isSuperset: false, supersetGroup: undefined };
  });
}

export const normaliseSupersets = (exercises: ExerciseDraft[]): ExerciseDraft[] =>
  applySupersetLinks(exercises, supersetLinks(exercises));

/** Links or unlinks the exercise at `index` with the next one. */
export function toggleLinkWithNext(exercises: ExerciseDraft[], index: number): ExerciseDraft[] {
  if (index < 0 || index >= exercises.length - 1) return exercises;
  const links = supersetLinks(exercises);
  links[index] = !links[index];
  return applySupersetLinks(exercises, links);
}
