import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CalendarDayItems } from '@indy-kitty/shared';
import { Button, Card, IconButton } from '../ui';
import { MonthGrid } from './MonthGrid';
import type { MonthCursor } from './useMonthCursor';
import styles from './MonthCard.module.css';

interface MonthCardProps {
  cursor: MonthCursor;
  buckets: Record<string, CalendarDayItems>;
  isFetching?: boolean;
  /** Shown before the month title, e.g. "Who's doing what". */
  titlePrefix?: string;
  /** Extra controls in the header (the week/month toggle). */
  extra?: ReactNode;
}

/** A month of dated things in a card, paged by month. Chips open their task, list or event; a day number starts an event. */
export const MonthCard = ({ cursor, buckets, isFetching, titlePrefix, extra }: MonthCardProps) => {
  const navigate = useNavigate();
  return (
    <Card
      title={`${titlePrefix ? `${titlePrefix} · ` : ''}${cursor.label}${isFetching ? ' · updating…' : ''}`}
      action={
        <div className={styles.nav}>
          {extra}
          <IconButton label="Previous month" size="sm" onClick={() => cursor.step(-1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <Button variant="ghost" size="sm" onClick={cursor.goToday} disabled={cursor.isCurrent}>
            This month
          </Button>
          <IconButton label="Next month" size="sm" onClick={() => cursor.step(1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      }
    >
      <MonthGrid
        days={cursor.days}
        buckets={buckets}
        onSelectDay={(day) => navigate(`/events/new?date=${day.key}`)}
        onSelectList={(id) => navigate(`/lists/${id}`)}
        onSelectTask={(id) => navigate(`/tasks/${id}`)}
        onSelectEvent={(id) => navigate(`/events/${id}`)}
      />
    </Card>
  );
};
