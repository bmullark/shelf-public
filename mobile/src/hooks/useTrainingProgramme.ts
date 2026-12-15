import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useGetListQuery, useGetListsQuery, useGetWorkoutSessionsQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../store/hooks';
import type { RootStackParamList } from '../navigation/AppNavigator';
import {
  coachNameOf,
  daysAgoLabel,
  idOf,
  isAssignedToMe,
  pickNextSession,
  pickTrainingProgramme,
} from '../utils/trainingProgramme';

/** The user's current programme, its sessions and what to do next (Today card, planners). */
export function useTrainingProgramme() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const userId = useAppSelector((state) => state.auth?.user?._id);
  const { data: listsData } = useGetListsQuery();
  const { data: recentData } = useGetWorkoutSessionsQuery({ status: 'completed', limit: 1 });

  const programme = pickTrainingProgramme(
    listsData?.lists ?? [],
    userId,
    idOf(recentData?.sessions?.[0]?.phase),
  );
  const programmeId = programme?._id ?? '';

  const { data: detail } = useGetListQuery(programmeId, { skip: !programme });
  const { data: lastData } = useGetWorkoutSessionsQuery(
    { phaseId: programmeId, status: 'completed', limit: 1 },
    { skip: !programme },
  );
  const { data: openData } = useGetWorkoutSessionsQuery(
    { phaseId: programmeId, status: 'in_progress', limit: 1 },
    { skip: !programme },
  );
  const lastCompleted = lastData?.sessions?.[0] ?? null;
  const sessions = detail?.tasks ?? [];
  // An unfinished session comes first: the card offers to resume it.
  const openDayId = idOf(openData?.sessions?.[0]?.workoutDay);
  const resumable = openDayId ? sessions.find((s) => s._id === openDayId) : undefined;

  const openProgramme = useCallback(() => {
    if (programmeId) navigation.navigate('WorkoutPhase', { phaseId: programmeId });
  }, [navigation, programmeId]);

  return {
    programme,
    sessions,
    lastCompleted,
    coachName: programme && isAssignedToMe(programme, userId) ? coachNameOf(programme) : null,
    nextSession: resumable ?? pickNextSession(sessions, lastCompleted),
    isResuming: !!resumable,
    lastTrained: daysAgoLabel(lastCompleted?.endTime ?? lastCompleted?.startTime),
    openProgramme,
  };
}
