import { dayKeyForValue, deadlineDate, deadlineFromList, formatClock, type CalendarMoveItem, type EventOccurrence, type List, type Task } from '@indy-kitty/shared';
import { getListColor } from '../../config/listColors';
import type { CalendarItemKind } from './EventChip';

export interface ChipModel {
  id: string;
  label: string;
  kind: CalendarItemKind;
  color?: string;
  timeLabel?: string;
  /** Set for list-backed chips so a click can open List detail. */
  listId?: string;
  /** Set for standalone task chips. */
  taskId?: string;
  /** Set for recurring-event occurrence chips. */
  eventId?: string;
  /** What a drag to another day moves; occurrences of recurring events can't be dragged. */
  move?: CalendarMoveItem;
}

const timeLabel = (value?: string | null): string | undefined => {
  const date = deadlineDate(value);
  if (!date) return undefined;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

/** `dayKey` is the cell the chip sits in: a multi-day event shows its time only on its first day. */
export const listChip = (list: List, dayKey?: string): ChipModel => {
  const kind: CalendarItemKind =
    list.type === 'event' ? 'event' : list.type === 'project' ? 'project' : 'list';
  return {
    id: `list-${list._id}`,
    label: list.name,
    kind,
    color: getListColor(list.color),
    // Only timed events show a time; projects are due-by (all-day by nature).
    // An event shows its start (on its first day); anything else the time it's due by, if it has one.
    timeLabel:
      kind === 'event'
        ? !list.allDay && (!dayKey || dayKey === dayKeyForValue(list.deadline))
          ? timeLabel(list.deadline)
          : undefined
        : deadlineFromList(list).time
          ? timeLabel(list.deadline)
          : undefined,
    listId: list._id,
    move: { kind: 'list', list },
  };
};

export const taskChip = (task: Task): ChipModel => ({
  id: `task-${task._id}`,
  label: task.title,
  kind: 'task',
  timeLabel: timeLabel(task.startTime ?? task.deadline),
  taskId: task._id,
  move: { kind: 'task', task },
});

export const occurrenceChip = (occ: EventOccurrence): ChipModel => ({
  id: `occ-${occ.event._id}-${occ.occurrenceDate}`,
  label: occ.event.title,
  kind: 'event',
  color: getListColor(occ.event.list && typeof occ.event.list !== 'string' ? occ.event.list.color : undefined),
  timeLabel: formatClock(occ.start),
  eventId: occ.event._id,
});
