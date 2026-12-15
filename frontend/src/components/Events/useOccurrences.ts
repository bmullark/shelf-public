import { useMemo } from 'react';
import { useGetEventOccurrencesQuery, localRangeFrom, dayKey, type EventOccurrence } from '@indy-kitty/shared';

/** Occurrences for `days` local days from `start`, memoised on the day key. */
export const useOccurrences = (start: Date, days: number): { occurrences: EventOccurrence[]; isLoading: boolean } => {
  const key = dayKey(start);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const range = useMemo(() => localRangeFrom(start, days), [key, days]);
  const { data, isLoading } = useGetEventOccurrencesQuery(range);
  return { occurrences: data?.occurrences ?? [], isLoading };
};
