import React, { useEffect, useMemo, useState } from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { convertWeightForDisplay, useGetWorkoutDayExercisesQuery, useGetWorkoutSessionQuery, type WorkoutDraft } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useAppSelector } from '../store/hooks';
import { buildBlocks, type WorkoutBlock } from '../utils/workoutBlocks';
import { hydrateWorkoutProgress, type HydratedProgress } from '../utils/hydrateWorkoutProgress';
import { readWorkoutDraft, rememberActiveSession } from '../utils/workoutDraft';
import { workoutScreenView } from '../utils/workoutScreenView';
import { RestTimerProvider, WorkoutStatusView } from '../components/workout';
import { WorkoutPlayerProvider } from '../components/workout/player/WorkoutPlayerContext';
import { WorkoutPlayer } from '../components/workout/player/WorkoutPlayer';

export type { WorkoutBlock };

const idOf = (ref: unknown): string =>
  typeof ref === 'string' ? ref : ref && typeof ref === 'object' && '_id' in ref ? String((ref as { _id: string })._id) : '';

/**
 * Opens a session where it left off: the server's logged sets merged with this
 * device's draft. With no connection the draft alone is enough to carry on.
 */
export const ActiveWorkoutScreen = () => {
  const navigation = useNavigation();
  const { sessionId } = useRoute<RouteProp<RootStackParamList, 'ActiveWorkout'>>().params;
  const user = useAppSelector((s) => s.auth?.user);

  const [draft, setDraft] = useState<WorkoutDraft | null | undefined>(undefined);
  useEffect(() => {
    readWorkoutDraft(sessionId).then(setDraft);
  }, [sessionId]);

  const session = useGetWorkoutSessionQuery(sessionId, { refetchOnMountOrArgChange: true });
  const workoutDayId = idOf(session.data?.session.workoutDay) || draft?.workoutDayId || '';
  const exercisesQuery = useGetWorkoutDayExercisesQuery(workoutDayId, { skip: !workoutDayId });
  const exercises = useMemo(
    () => (exercisesQuery.data?.exercises.all?.length ? exercisesQuery.data.exercises.all : draft?.exercises ?? []),
    [exercisesQuery.data, draft],
  );
  const programmeBlocks = useMemo(() => buildBlocks(exercises), [exercises]);

  // Wait for the fresh fetch (it fails fast offline) so a cached copy isn't merged.
  const sessionSettled = !session.isFetching;
  const exercisesSettled = !workoutDayId || !exercisesQuery.isFetching;
  const ready = draft !== undefined && sessionSettled && exercisesSettled;

  // Hydrate once; later refetches (each logged set refreshes the session) must not reset the player.
  const [initial, setInitial] = useState<HydratedProgress | null>(null);
  useEffect(() => {
    if (!ready || initial || programmeBlocks.length === 0) return;
    setInitial(
      hydrateWorkoutProgress({
        programmeBlocks,
        logs: session.data?.session.exerciseLogs ?? [],
        draft: draft ?? null,
        toDisplayWeight: (kg) => convertWeightForDisplay(kg, user ?? null),
      }),
    );
    if (workoutDayId) rememberActiveSession(workoutDayId, sessionId);
  }, [ready, initial, programmeBlocks, session.data, draft, user, workoutDayId, sessionId]);

  const view = workoutScreenView({
    hydrated: initial !== null,
    status: session.data?.session.status,
    ready,
    hasWorkoutDay: Boolean(workoutDayId),
    blockCount: programmeBlocks.length,
  });
  if (view === 'finished') {
    return <WorkoutStatusView title="This workout has finished" message="Open it from Workout history to see the overview." onBack={navigation.goBack} />;
  }
  if (view === 'noWorkoutDay') {
    return (
      <WorkoutStatusView
        title="Couldn't open this workout"
        message="It hasn't been opened on this phone yet, so it needs a connection the first time."
        onBack={navigation.goBack}
      />
    );
  }
  if (view === 'noExercises') return <WorkoutStatusView title="No exercises found" onBack={navigation.goBack} />;
  if (view === 'loading' || !initial) return <WorkoutStatusView loading title="Loading workout..." />;

  return (
    <RestTimerProvider>
      <WorkoutPlayerProvider
        sessionId={sessionId}
        workoutDayId={workoutDayId}
        programmeExercises={exercises}
        programmeBlocks={programmeBlocks}
        initial={initial}
        onAbandoned={navigation.goBack}
      >
        <WorkoutPlayer />
      </WorkoutPlayerProvider>
    </RestTimerProvider>
  );
};
