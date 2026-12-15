import {
  convertWeightForStorage,
  useLogExerciseSetMutation,
  type ExerciseLog,
  type Task,
  type User,
  type WorkoutSetInput,
} from '@indy-kitty/shared';
import { enqueueSetLog } from '../utils/workoutOfflineQueue';
import { substituteIdFor } from '../utils/workoutLogging';
import { getExerciseMetadata } from '../utils/workoutBlocks';


interface Args {
  sessionId: string;
  user: User | null | undefined;
  substitutions: Record<string, Task>;
  drain: () => unknown;
}

/** Logs a single-exercise block's filled sets (online, or queued for later). */
export const useSingleBlockLogging = ({ sessionId, user, substitutions, drain }: Args) => {
  const [logSet] = useLogExerciseSetMutation();

  const logOneSet = async (exercise: Task, log: ExerciseLog | null, set: WorkoutSetInput, setNumber: number) => {
    const weight = set.weight ? convertWeightForStorage(parseFloat(set.weight), user ?? null) : undefined;
    const reps = set.reps ? parseInt(set.reps, 10) : undefined;
    const rpe = set.rpe ? parseFloat(set.rpe) : undefined;

    if (log) {
      try {
        await logSet({ logId: log._id, data: { setNumber, weight, reps, rpe } }).unwrap();
        return;
      } catch {
        // network failure — fall through to queue
      }
    }

    // Log creation failed (offline during init) or logSet failed — queue for later
    await enqueueSetLog({
      sessionId,
      exerciseId: exercise._id,
      substitutedExerciseId: substituteIdFor(substitutions, exercise._id),
      setNumber,
      weight,
      reps,
      rpe,
    });
    drain(); // attempt drain immediately; fast-fails if still offline
  };

  /** Sends the filled rows (set number = row position); reports a gap before a filled row. */
  const logBlock = async (
    exercise: Task,
    sets: WorkoutSetInput[],
    log: ExerciseLog | null,
  ): Promise<{ hasSkippedSets: boolean }> => {
    const meta = getExerciseMetadata(exercise);
    const relevant = meta.duration ? sets.slice(0, meta.sets) : sets;
    const filled = relevant.map((s) => (meta.duration ? !!s.reps : !!(s.weight || s.reps)));
    const hasSkippedSets = !meta.duration && filled.some((f, i) => !f && filled.slice(i + 1).some(Boolean));

    if (!filled.some(Boolean)) return { hasSkippedSets };

    for (let i = 0; i < relevant.length; i++) {
      if (filled[i]) await logOneSet(exercise, log, relevant[i], i + 1);
    }

    return { hasSkippedSets };
  };

  return { logBlock };
};
