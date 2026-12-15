import type { CalendarDay, CalendarDayItems } from '@indy-kitty/shared';
import { CalendarChip, useDayDropTarget } from './CalendarDnd';
import { listChip, taskChip, occurrenceChip, type ChipModel } from './chipModel';
import styles from './DayCell.module.css';

export interface DayCellProps {
  day: CalendarDay;
  items?: CalendarDayItems;
  onSelectDay: (day: CalendarDay) => void;
  onSelectList: (listId: string) => void;
  onSelectTask: (taskId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

const MAX_VISIBLE = 3;

export const DayCell = ({ day, items, onSelectDay, onSelectList, onSelectTask, onSelectEvent }: DayCellProps) => {
  const chips: ChipModel[] = [
    ...(items?.occurrences ?? []).map(occurrenceChip),
    ...(items?.lists ?? []).map((list) => listChip(list, day.key)),
    ...(items?.tasks ?? []).map(taskChip),
  ];
  const visible = chips.slice(0, MAX_VISIBLE);
  const drop = useDayDropTarget(day.key);
  const overflow = chips.length - visible.length;

  const cellClass = [
    styles.cell,
    day.inCurrentMonth ? '' : styles.adjacent,
    day.isToday ? styles.today : '',
    drop.isOver ? styles.dropTarget : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={drop.ref} className={cellClass}>
      <button
        type="button"
        className={styles.dayNumber}
        onClick={() => onSelectDay(day)}
        aria-label={`Add to ${day.key}`}
      >
        {day.day}
      </button>

      <div className={styles.chips}>
        {visible.map((chip) => (
          <CalendarChip
            key={chip.id}
            chip={chip}
            dayKey={day.key}
            onOpen={() =>
              chip.eventId
                ? onSelectEvent(chip.eventId)
                : chip.listId
                  ? onSelectList(chip.listId)
                  : chip.taskId && onSelectTask(chip.taskId)
            }
          />
        ))}
        {overflow > 0 && (
          <button type="button" className={styles.more} onClick={() => onSelectDay(day)}>
            +{overflow} more
          </button>
        )}
      </div>
    </div>
  );
};
