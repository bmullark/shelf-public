import type { ExerciseLog } from '../types-workout';

/**
 * The most recent log of this exercise from a *different* session: what the
 * "Last session" table shows. History is newest-first and includes the
 * in-progress session once a set has been logged, so it must be skipped.
 */
export function lastSessionLog(logs: ExerciseLog[] | undefined, currentSessionId: string): ExerciseLog | undefined {
  return logs?.find((l) => l.workoutSession !== currentSessionId && l.sets.length > 0);
}
