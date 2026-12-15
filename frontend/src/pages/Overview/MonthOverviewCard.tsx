import { useMemo, type ReactNode } from 'react';
import { bucketByDay } from '@indy-kitty/shared';
import { CalendarDnd, MonthCard, useMonthCursor, useMovableCalendar } from '../../components/Calendar';
import { filterCalendar } from './overviewModel';

/** The month across every list, optionally narrowed to some lists (`scope`, the group filter). */
export const MonthOverviewCard = ({ scope, extra }: { scope: Set<string> | null; extra?: ReactNode }) => {
  const cursor = useMonthCursor();
  const { calendar, isFetching, move } = useMovableCalendar(cursor.range);
  const buckets = useMemo(() => {
    const data = filterCalendar(calendar, scope);
    return bucketByDay(data.lists, data.tasks, data.occurrences);
  }, [calendar, scope]);
  return (
    <CalendarDnd onMove={move}>
      <MonthCard cursor={cursor} buckets={buckets} isFetching={isFetching} extra={extra} />
    </CalendarDnd>
  );
};
