import { useMemo, type ReactNode } from 'react';
import { scheduleDayBuckets, useGetGroupScheduleQuery } from '@indy-kitty/shared';
import { MonthCard, useMonthCursor } from '../../../components/Calendar';

/** The group's month: everyone's dated tasks and events, each labelled with who does it. */
export const GroupMonthCard = ({ groupId, extra }: { groupId: string; extra?: ReactNode }) => {
  const cursor = useMonthCursor();
  const { data, isFetching } = useGetGroupScheduleQuery({ groupId, ...cursor.range });
  const buckets = useMemo(() => (data ? scheduleDayBuckets(data) : {}), [data]);
  return <MonthCard cursor={cursor} buckets={buckets} isFetching={isFetching} titlePrefix="Who’s doing what" extra={extra} />;
};
