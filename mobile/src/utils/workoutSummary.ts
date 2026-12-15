import type { SupersetProgress, Task, WorkoutLoggedSet, WorkoutSetInput } from '@indy-kitty/shared';
import { getExerciseMetadata, type WorkoutBlock } from './workoutBlocks';
import { resolveLoggedExercise } from './workoutLogging';

export interface SummaryEntry {
  exercise: Task;
  sets: WorkoutLoggedSet[];
}

interface Args {
  blocks: WorkoutBlock[];
  allBlockSets: Record<number, WorkoutSetInput[]>;
  supersetState: Record<number, SupersetProgress>;
  substitutions: Record<string, Task>;
  toStorageWeight: (display: number) => number;
}

/**
 * The whole session as this device knows it (server sets were merged in when the
 * player opened). Used for the finish screen when the server can't be reached.
 */
export function localWorkoutSummary({ blocks, allBlockSets, supersetState, substitutions, toStorageWeight }: Args): SummaryEntry[] {
  return blocks.flatMap((block, index): SummaryEntry[] => {
    if (block.kind === 'superset') {
      const logged = supersetState[index]?.logged ?? {};
      return block.exercises
        .map((ex) => ({ exercise: resolveLoggedExercise(ex, substitutions[ex._id]), sets: logged[ex._id] ?? [] }))
        .filter((e) => e.sets.length > 0);
    }
    const exercise = block.exercises[0];
    const { duration, sets: target } = getExerciseMetadata(exercise);
    const rows = allBlockSets[index] ?? [];
    const sets = (duration ? rows.slice(0, target) : rows)
      .map((row, i) => ({
        setNumber: i + 1,
        weight: !duration && row.weight ? toStorageWeight(parseFloat(row.weight)) : undefined,
        reps: row.reps ? parseInt(row.reps, 10) : undefined,
      }))
      .filter((s) => s.weight !== undefined || s.reps !== undefined);
    return sets.length ? [{ exercise: resolveLoggedExercise(exercise, substitutions[exercise._id]), sets }] : [];
  });
}
