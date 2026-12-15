import { useWorkoutSync } from '../../hooks/useWorkoutSync';

/** Mounted once at the app root so offline sets and finishes sync even after the player closes. */
export const WorkoutOfflineSync = () => {
  useWorkoutSync();
  return null;
};
