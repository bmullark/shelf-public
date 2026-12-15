import { useNavigate } from 'react-router-dom';
import { dayKey, WEEKDAY_LABELS, type CalendarDayItems } from '@indy-kitty/shared';
import { CalendarChip, useDayDropTarget } from '../../components/Calendar';
import { listChip, occurrenceChip, taskChip, type ChipModel } from '../../components/Calendar/chipModel';
import { cx } from '../../components/ui';
import styles from './Overview.module.css';

const MAX_CHIPS = 8;

const chipsFor = (key: string, items?: CalendarDayItems): ChipModel[] =>
  !items
    ? []
    : [
        ...items.occurrences.map(occurrenceChip),
        ...items.lists.map((l) => listChip(l, key)),
        ...items.tasks.map(taskChip),
      ].sort((a, b) => (a.timeLabel ?? '99').localeCompare(b.timeLabel ?? '99'));

interface WeekDayProps {
  date: Date;
  weekday: string;
  today: string;
  items?: CalendarDayItems;
}

const WeekDay = ({ date, weekday, today, items }: WeekDayProps) => {
  const navigate = useNavigate();
  const key = dayKey(date);
  const chips = chipsFor(key, items);
  const drop = useDayDropTarget(key);
  const open = (c: ChipModel) => {
    if (c.eventId) navigate(`/events/${c.eventId}`);
    else if (c.listId) navigate(`/lists/${c.listId}`);
    else if (c.taskId) navigate(`/tasks/${c.taskId}`);
  };
  return (
    <div ref={drop.ref} className={cx(styles.day, key === today && styles.today, key < today && styles.past, drop.isOver && styles.dropTarget)}>
      <div className={styles.dayHeader}>
        <span>{weekday}</span>
        <span className={styles.dayNumber}>{date.getDate()}</span>
      </div>
      <div className={styles.dayItems}>
        {chips.slice(0, MAX_CHIPS).map((c) => (
          <CalendarChip key={c.id} chip={c} dayKey={key} onOpen={() => open(c)} />
        ))}
        {chips.length > MAX_CHIPS && <span className={styles.more}>+{chips.length - MAX_CHIPS} more</span>}
        {chips.length === 0 && <span className={styles.free}>Free</span>}
      </div>
    </div>
  );
};

/** Seven columns, Monday first: every dated thing across the user's lists. */
export const WeekStrip = ({ days, buckets }: { days: Date[]; buckets: Record<string, CalendarDayItems> }) => {
  const today = dayKey(new Date());
  return (
    <div className={styles.week}>
      {days.map((d, i) => (
        <WeekDay key={dayKey(d)} date={d} weekday={WEEKDAY_LABELS[i]} today={today} items={buckets[dayKey(d)]} />
      ))}
    </div>
  );
};
