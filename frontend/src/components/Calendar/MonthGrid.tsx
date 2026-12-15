import type { CalendarDay, CalendarDayItems } from '@indy-kitty/shared';
import { WEEKDAY_LABELS } from '@indy-kitty/shared';
import { DayCell } from './DayCell';
import styles from './MonthGrid.module.css';

export interface MonthGridProps {
  days: CalendarDay[];
  buckets: Record<string, CalendarDayItems>;
  onSelectDay: (day: CalendarDay) => void;
  onSelectList: (listId: string) => void;
  onSelectTask: (taskId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

export const MonthGrid = ({
  days,
  buckets,
  onSelectDay,
  onSelectList,
  onSelectTask,
  onSelectEvent,
}: MonthGridProps) => (
  <div className={styles.scroll}>
  <div className={styles.grid}>
    {WEEKDAY_LABELS.map((label) => (
      <div key={label} className={styles.weekday}>
        {label}
      </div>
    ))}
    {days.map((day) => (
      <DayCell
        key={day.key}
        day={day}
        items={buckets[day.key]}
        onSelectDay={onSelectDay}
        onSelectList={onSelectList}
        onSelectTask={onSelectTask}
        onSelectEvent={onSelectEvent}
      />
    ))}
  </div>
  </div>
);
