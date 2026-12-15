import { useMemo } from 'react';
import { useGetEventOccurrencesQuery, localRangeFrom, dayKey, type EventOccurrence } from '@indy-kitty/shared';

/** Occurrences for `days` local days starting at `start` (memoised on the day key
 *  so a fresh Date each render doesn't refetch). */
export const useOccurrences = (start: Date, days: number): { occurrences: EventOccurrence[]; isLoading: boolean } => {
  const key = dayKey(start);
  const range = useMemo(() => localRangeFrom(start, days), [key, days]); // eslint-disable-line react-hooks/exhaustive-deps
  const { data, isLoading } = useGetEventOccurrencesQuery(range);
  return { occurrences: data?.occurrences ?? [], isLoading };
};
