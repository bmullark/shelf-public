import type { Task } from '@indy-kitty/shared';

export type WorkoutBlock =
  | { kind: 'single'; exercises: Task[] }
  | { kind: 'superset'; group: string; exercises: Task[] };

/** Consecutive non-warmup exercises sharing a `setGroup` become one superset block. */
export function buildBlocks(exercises: Task[]): WorkoutBlock[] {
  const blocks: WorkoutBlock[] = [];
  let i = 0;
  while (i < exercises.length) {
    const ex = exercises[i];
    const workout = ex.metadata?.workout || {};
    const group = workout.setGroup;
    const isExercise = workout.type !== 'warmup';

    if (group && isExercise) {
      const members = [ex];
      let j = i + 1;
      while (
        j < exercises.length &&
        exercises[j].metadata?.workout?.setGroup === group &&
        exercises[j].metadata?.workout?.type !== 'warmup'
      ) {
        members.push(exercises[j]);
        j++;
      }
      blocks.push(members.length > 1
        ? { kind: 'superset', group, exercises: members }
        : { kind: 'single', exercises: members });
      i = j;
    } else {
      blocks.push({ kind: 'single', exercises: [ex] });
      i++;
    }
  }
  return blocks;
}

/** Prescription for a single exercise; `"45s"` reps are treated as a timed set. */
export const getExerciseMetadata = (exercise: Task) => {
  const metadata = exercise?.metadata?.workout || {};
  const repsStr = String(metadata.reps || '');
  const repsDuration = /^\d+s$/.test(repsStr) ? parseInt(repsStr, 10) : undefined;
  const duration: number | undefined = metadata.duration ?? repsDuration;
  return {
    sets: Number(metadata.sets) || 3,
    reps: repsStr || '10',
    duration,
    restSeconds: Number(metadata.restSeconds) || Number(metadata.rest) || 60,
  };
};
