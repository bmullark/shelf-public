import { useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { bucketByDay } from '@indy-kitty/shared';
import { CalendarDnd, useMovableCalendar } from '../../components/Calendar';
import { Button, Card, IconButton } from '../../components/ui';
import { WeekStrip } from './WeekStrip';
import { filterCalendar, weekRange, weekStartOf } from './overviewModel';
import styles from './Overview.module.css';

const rangeLabel = (days: Date[]) =>
  `${days[0].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;

/** A pageable week strip of every dated thing, optionally narrowed to some lists (`scope`). */
export const WeekCard = ({ scope, extra }: { scope: Set<string> | null; extra?: ReactNode }) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const { days, range } = useMemo(() => weekRange(weekStartOf(new Date(), weekOffset)), [weekOffset]);
  const { calendar, isFetching, move } = useMovableCalendar(range);

  const buckets = useMemo(() => {
    const data = filterCalendar(calendar, scope);
    return bucketByDay(data.lists, data.tasks, data.occurrences);
  }, [calendar, scope]);

  return (
    <Card
      title={`Week of ${rangeLabel(days)}${isFetching ? ' · updating…' : ''}`}
      action={
        <div className={styles.weekNav}>
          {extra}
          <IconButton label="Previous week" size="sm" onClick={() => setWeekOffset((w) => w - 1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0}>
            This week
          </Button>
          <IconButton label="Next week" size="sm" onClick={() => setWeekOffset((w) => w + 1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      }
    >
      <CalendarDnd onMove={move}>
        <WeekStrip days={days} buckets={buckets} />
      </CalendarDnd>
    </Card>
  );
};
