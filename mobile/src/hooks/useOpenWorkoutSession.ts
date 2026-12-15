import { useEffect, useState } from 'react';
import { useGetWorkoutSessionsQuery } from '@indy-kitty/shared';
import { findActiveSession } from '../utils/workoutDraft';

/** Whether this workout has an unfinished session to resume (server, or this phone when offline). */
export function useOpenWorkoutSession(workoutDayId: string, skip = false) {
  const { data } = useGetWorkoutSessionsQuery({ workoutDayId, status: 'in_progress', limit: 1 }, { skip: skip || !workoutDayId });
  const [localId, setLocalId] = useState<string | null>(null);
  useEffect(() => {
    if (!skip && workoutDayId) findActiveSession(workoutDayId).then(setLocalId);
  }, [workoutDayId, skip]);
  return !!data?.sessions?.[0] || (!data && !!localId);
}
