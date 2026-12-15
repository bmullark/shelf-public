import { useMemo, useState } from 'react';
import { useGetExercisesQuery, collectEquipment, collectMuscleGroups } from '@indy-kitty/shared';
import { filterExercises, EMPTY_FILTER, type ExerciseFilter } from './filterExercises';

/** Bank data + filter state shared by the bank page and the builder sidebar. */
export function useExerciseBank() {
  const { data, isLoading, isError } = useGetExercisesQuery();
  const [filter, setFilter] = useState<ExerciseFilter>(EMPTY_FILTER);
  const templates = useMemo(() => data?.items ?? [], [data]);

  return {
    isLoading,
    isError,
    total: templates.length,
    filter,
    setFilter,
    equipmentOptions: useMemo(() => collectEquipment(templates), [templates]),
    muscleOptions: useMemo(() => collectMuscleGroups(templates), [templates]),
    results: useMemo(() => filterExercises(templates, filter), [templates, filter]),
  };
}

export type ExerciseBankState = ReturnType<typeof useExerciseBank>;
