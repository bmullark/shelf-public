export type WorkoutScreenView = 'player' | 'finished' | 'loading' | 'noWorkoutDay' | 'noExercises';

interface Input {
  hydrated: boolean;
  status: string | undefined;
  ready: boolean;
  hasWorkoutDay: boolean;
  blockCount: number;
}

/**
 * Once the player is hydrated it stays mounted: logging a set refetches the
 * session, and unmounting the player then would restart it from the start.
 */
export const workoutScreenView = ({ hydrated, status, ready, hasWorkoutDay, blockCount }: Input): WorkoutScreenView => {
  if (hydrated) return 'player';
  if (status && status !== 'in_progress') return 'finished';
  if (!ready) return 'loading';
  if (!hasWorkoutDay) return 'noWorkoutDay';
  if (blockCount === 0) return 'noExercises';
  return 'loading';
};
