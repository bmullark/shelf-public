import type { Task } from '@indy-kitty/shared';

/** A run of exercises rendered together — a superset block or a lone exercise. */
export interface ExerciseGroup {
  isSuperset: boolean;
  /** Stable key for the group (the shared setGroup letter, or the single id). */
  key: string;
  exercises: Task[];
}

/**
 * Groups consecutive exercises that share a truthy `metadata.workout.setGroup`
 * letter into superset blocks (matching the active-player's block builder); every
 * other exercise becomes its own single-item group. A lone exercise that happens
 * to carry a setGroup is not a superset. Order is preserved.
 */
export function groupBySuperset(exercises: Task[]): ExerciseGroup[] {
  const groups: ExerciseGroup[] = [];
  let i = 0;
  while (i < exercises.length) {
    const letter = exercises[i].metadata?.workout?.setGroup;
    if (letter) {
      let j = i + 1;
      while (j < exercises.length && exercises[j].metadata?.workout?.setGroup === letter) j++;
      if (j - i >= 2) {
        groups.push({ isSuperset: true, key: `ss-${letter}`, exercises: exercises.slice(i, j) });
        i = j;
        continue;
      }
    }
    groups.push({ isSuperset: false, key: exercises[i]._id, exercises: [exercises[i]] });
    i++;
  }
  return groups;
}
