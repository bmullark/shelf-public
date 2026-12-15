import { useRef } from 'react';
import {
  convertWeightForStorage,
  useGetOrCreateExerciseLogMutation,
  useLogExerciseSetMutation,
} from '@indy-kitty/shared';
import type { SupersetProgress, Task, User, WorkoutLoggedSet, WorkoutSetInput } from '@indy-kitty/shared';
import { enqueueSetLog } from '../../../utils/workoutOfflineQueue';
import { substituteIdFor } from '../../../utils/workoutLogging';

interface Options {
  sessionId: string;
  user: User | null;
  substitutions: Record<string, Task>;
  savedState?: SupersetProgress;
}

/**
 * Persists one superset set at a time (online, or queued offline) and keeps the
 * per-exercise list of sets logged this session for the "This session" table.
 */
export function useSupersetSetLogging({ sessionId, user, substitutions, savedState }: Options) {
  const [getOrCreateLog] = useGetOrCreateExerciseLogMutation();
  const [logSet] = useLogExerciseSetMutation();
  const loggedRef = useRef<Record<string, WorkoutLoggedSet[]>>(savedState?.logged ?? {});
  const logIdRef = useRef<Record<string, string>>(savedState?.logIds ?? {});

  const ensureLogId = async (exercise: Task): Promise<string | null> => {
    if (logIdRef.current[exercise._id]) return logIdRef.current[exercise._id];
    try {
      const result = await getOrCreateLog({
        sessionId,
        exerciseId: exercise._id,
        substitutedExerciseId: substituteIdFor(substitutions, exercise._id),
      }).unwrap();
      logIdRef.current[exercise._id] = result.log._id;
      return result.log._id;
    } catch (err) {
      console.error('Failed to create exercise log:', err);
      return null;
    }
  };

  /** Returns false when the row was empty and nothing was saved. */
  const persistSet = async (exercise: Task, setNumber: number, input: WorkoutSetInput): Promise<boolean> => {
    if (!input.weight && !input.reps) return false;
    const weight = input.weight ? convertWeightForStorage(parseFloat(input.weight), user) : undefined;
    const reps = input.reps ? parseInt(input.reps, 10) : undefined;
    const rpe = input.rpe ? parseFloat(input.rpe) : undefined;

    const logId = await ensureLogId(exercise);
    const queued = {
      sessionId,
      exerciseId: exercise._id,
      substitutedExerciseId: substituteIdFor(substitutions, exercise._id),
      setNumber,
      weight,
      reps,
      rpe,
    };
    if (logId) {
      try {
        await logSet({ logId, data: { setNumber, weight, reps, rpe } }).unwrap();
      } catch {
        await enqueueSetLog(queued);
      }
    } else {
      await enqueueSetLog(queued);
    }

    const existing = loggedRef.current[exercise._id] || [];
    loggedRef.current[exercise._id] = [
      ...existing.filter((s) => s.setNumber !== setNumber),
      { setNumber, weight, reps, rpe },
    ].sort((a, b) => a.setNumber - b.setNumber);
    return true;
  };

  return { loggedRef, logIdRef, persistSet };
}
