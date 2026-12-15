import { useCallback, useEffect, useState } from 'react';
import { useGetListQuery, useLazyGetWorkoutDayExercisesQuery } from '@indy-kitty/shared';
import type { List, Task } from '@indy-kitty/shared';
import { snapshotFromServer, type ProgrammeSnapshot } from './programmeMapping';

/** Loads a programme List, its sessions and each session's exercises. */
export function useProgrammeLoader(listId: string | null) {
  const listQuery = useGetListQuery(listId ?? '', { skip: !listId });
  const [fetchDay] = useLazyGetWorkoutDayExercisesQuery();
  const [snapshot, setSnapshot] = useState<ProgrammeSnapshot | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (list: List, days: Task[]) => {
      try {
        const results = await Promise.all(days.map((d) => fetchDay(d._id, false).unwrap()));
        const exercisesByDay = Object.fromEntries(days.map((d, i) => [d._id, results[i].exercises.all]));
        setSnapshot(snapshotFromServer(list, days, exercisesByDay));
        setError(null);
      } catch {
        setError('Could not load this programme.');
      }
    },
    [fetchDay]
  );

  const data = listQuery.data;
  useEffect(() => {
    if (data) load(data.list, data.tasks);
  }, [data, load]);

  const reload = useCallback(async () => {
    const result = await listQuery.refetch();
    if (result.data) await load(result.data.list, result.data.tasks);
  }, [listQuery, load]);

  return {
    list: data?.list ?? null,
    snapshot,
    isLoading: Boolean(listId) && !snapshot && !error,
    error: listQuery.isError ? 'Programme not found.' : error,
    reload,
  };
}
