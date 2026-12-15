import { useCallback, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useStartWorkoutSessionMutation } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { findActiveSession, rememberActiveSession } from '../utils/workoutDraft';

/**
 * Start a session for a programme day and open the player. The server resumes an
 * unfinished session for the same day; with no connection, the one this phone
 * last had open is reopened from its draft.
 */
export function useStartWorkout() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [startWorkoutSession, { isLoading: isStarting }] = useStartWorkoutSessionMutation();
  const [startError, setStartError] = useState<string | null>(null);

  const start = useCallback(
    async (workoutDayId: string, phaseId?: string) => {
      setStartError(null);
      try {
        const { session } = await startWorkoutSession({ workoutDayId, phaseId, deviceType: 'mobile' }).unwrap();
        await rememberActiveSession(workoutDayId, session._id, new Date(session.startTime).getTime());
        navigation.navigate('ActiveWorkout', { sessionId: session._id });
      } catch {
        const local = await findActiveSession(workoutDayId);
        if (local) navigation.navigate('ActiveWorkout', { sessionId: local });
        else setStartError("Couldn't start the workout. A new session needs a connection; check it and try again.");
      }
    },
    [navigation, startWorkoutSession],
  );

  return { start, isStarting, startError };
}
