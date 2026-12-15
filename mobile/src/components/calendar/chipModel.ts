import { dayKeyForValue, deadlineFromList, formatClock, type EventOccurrence, type List, type Task } from '@indy-kitty/shared';

export type CalendarItemKind = 'event' | 'project' | 'list' | 'task';

export interface ChipModel {
  id: string;
  label: string;
  kind: CalendarItemKind;
  timeLabel?: string;
  listId?: string;
  taskId?: string;
  eventId?: string;
}

const timeLabel = (value?: string | null): string | undefined => {
  if (!value) return undefined;
  const asNum = Number(value);
  const date = Number.isFinite(asNum) && String(asNum) === value.trim()
    ? new Date(asNum)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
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
  };
};

export const taskChip = (task: Task): ChipModel => ({
  id: `task-${task._id}`,
  label: task.title,
  kind: 'task',
  timeLabel: timeLabel(task.startTime ?? task.deadline),
  taskId: task._id,
});

export const occurrenceChip = (occ: EventOccurrence): ChipModel => ({
  id: `occ-${occ.event._id}-${occ.occurrenceDate}`,
  label: occ.event.title,
  kind: 'event',
  timeLabel: formatClock(occ.start),
  eventId: occ.event._id,
});
