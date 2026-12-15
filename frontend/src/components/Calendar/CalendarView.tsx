import { useMemo } from 'react';
import { bucketByDay } from '@indy-kitty/shared';
import { CalendarDnd } from './CalendarDnd';
import { MonthGrid } from './MonthGrid';
import { useMovableCalendar } from './useMovableCalendar';
import { useMonthCursor } from './useMonthCursor';
import styles from './CalendarView.module.css';

export interface CalendarViewProps {
  onOpenList: (listId: string) => void;
  onOpenTask: (taskId: string) => void;
  onOpenEvent: (eventId: string) => void;
  /** A day was clicked ('YYYY-MM-DD'): start a new event on it. */
  onNewEvent: (dayKey: string) => void;
}

export const CalendarView = ({ onOpenList, onOpenTask, onOpenEvent, onNewEvent }: CalendarViewProps) => {
  const { label, days, range, step, goToday } = useMonthCursor();
  const { calendar, isFetching, move } = useMovableCalendar(range);

  const buckets = useMemo(() => bucketByDay(calendar.lists, calendar.tasks, calendar.occurrences), [calendar]);

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>
            {label}
          </h1>
          {isFetching && <span className={styles.loading}>Updating…</span>}
        </div>
        <div className={styles.controls}>
          <button type="button" className={styles.navButton} onClick={() => step(-1)} aria-label="Previous month">
            ‹
          </button>
          <button type="button" className={styles.todayButton} onClick={goToday}>
            Today
          </button>
          <button type="button" className={styles.navButton} onClick={() => step(1)} aria-label="Next month">
            ›
          </button>
        </div>
      </header>

      <CalendarDnd onMove={move}>
        <MonthGrid
          days={days}
          buckets={buckets}
          onSelectDay={(day) => onNewEvent(day.key)}
          onSelectList={onOpenList}
          onSelectTask={onOpenTask}
          onSelectEvent={onOpenEvent}
        />
      </CalendarDnd>

    </div>
  );
};
