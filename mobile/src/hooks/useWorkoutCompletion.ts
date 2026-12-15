import { useUpdateWorkoutSessionMutation } from '@indy-kitty/shared';
import { showDialog } from '@indy-kitty/ui-primitives';
import { enqueueCompletion } from '../utils/workoutOfflineQueue';
import { clearWorkoutDraft, forgetActiveSession } from '../utils/workoutDraft';
import { useMarkWorkoutOnPlan } from './useMarkWorkoutOnPlan';

export type FinishMode = 'synced' | 'queued';

interface Args {
  sessionId: string;
  workoutDayId: string;
  drain: () => Promise<unknown>;
  onCompleted: (mode: FinishMode) => void;
  onAbandoned: () => void;
}

/**
 * Complete (ticks today's plan) or abandon the session. With no connection the
 * finish is queued and sent once the session's sets have synced.
 */
export const useWorkoutCompletion = ({ sessionId, workoutDayId, drain, onCompleted, onAbandoned }: Args) => {
  const [updateSession] = useUpdateWorkoutSessionMutation();
  const markOnPlan = useMarkWorkoutOnPlan();

  const completeWorkout = async () => {
    const endTime = new Date().toISOString();
    await drain();
    let mode: FinishMode = 'synced';
    try {
      await updateSession({ sessionId, data: { status: 'completed', endTime } }).unwrap();
      await forgetActiveSession(sessionId);
      await markOnPlan(workoutDayId).catch(() => {});
    } catch {
      await enqueueCompletion({ sessionId, workoutDayId, endTime });
      mode = 'queued';
    }
    await clearWorkoutDraft(sessionId);
    onCompleted(mode);
  };

  const abandonWorkout = () => {
    showDialog('Abandon Workout', 'Are you sure you want to abandon this workout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Abandon',
        style: 'destructive',
        onPress: async () => {
          try {
            await updateSession({ sessionId, data: { status: 'abandoned', endTime: new Date().toISOString() } }).unwrap();
          } catch {
            // Offline: the server closes it once the resume window passes.
          }
          await clearWorkoutDraft(sessionId);
          await forgetActiveSession(sessionId);
          onAbandoned();
        },
      },
    ]);
  };

  return { completeWorkout, abandonWorkout };
};
