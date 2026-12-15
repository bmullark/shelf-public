import { dayKey, dayKeyForValue, type EventOccurrence, type Group, type List, type Task } from '@indy-kitty/shared';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Monday 00:00 local of the week containing `now`, shifted by `weekOffset` weeks. */
export function weekStartOf(now: Date, weekOffset = 0): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + weekOffset * 7);
  return d;
}

/** The seven local days from `start`, with keys, and the ISO range for the calendar query. */
export function weekRange(start: Date) {
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6, 23, 59, 59, 999);
  return { days, keys: days.map(dayKey), range: { from: start.toISOString(), to: end.toISOString() } };
}

const idOf = (ref: unknown): string | null =>
  !ref ? null : typeof ref === 'string' ? ref : (ref as { _id?: string })._id ?? null;

/** Narrow calendar data to the lists in `listIds` (a group's lists). `null` keeps everything. */
export function filterCalendar(
  data: { lists: List[]; tasks: Task[]; occurrences: EventOccurrence[] },
  listIds: Set<string> | null
) {
  if (!listIds) return data;
  const keep = (ref: unknown) => {
    const id = idOf(ref);
    return id !== null && listIds.has(id);
  };
  return {
    lists: data.lists.filter((l) => listIds.has(l._id)),
    tasks: data.tasks.filter((t) => keep(t.list)),
    occurrences: data.occurrences.filter((o) => keep(o.event.list)),
  };
}

export interface ProjectProgress {
  list: List;
  done: number;
  total: number;
  /** Whole days until the deadline (negative = overdue), or null. */
  daysLeft: number | null;
}

/** Project lists by nearest deadline first (undated last), with done/total counts. */
export function projectProgress(lists: List[], now: Date): ProjectProgress[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return lists
    .filter((l) => l.type === 'project' && !l.archivedAt)
    .map((list) => {
      const total = list.taskCount ?? 0;
      const key = dayKeyForValue(list.deadline);
      const daysLeft = key ? Math.round((new Date(`${key}T00:00:00`).getTime() - today) / DAY_MS) : null;
      return { list, total, done: total - (list.incompleteCount ?? 0), daysLeft };
    })
    .sort((a, b) => (a.daysLeft ?? Infinity) - (b.daysLeft ?? Infinity) || a.list.name.localeCompare(b.list.name));
}

export interface UpcomingEvent {
  list: List;
  start: Date;
  going: number;
  invited: number;
}

/** Event lists starting within `days` days (or still running), soonest first. */
export function upcomingEvents(lists: List[], now: Date, days = 60): UpcomingEvent[] {
  const horizon = now.getTime() + days * DAY_MS;
  return lists
    .filter((l) => l.type === 'event' && l.deadline && !l.archivedAt)
    .map((list) => ({
      list,
      start: new Date(list.deadline as string),
      going: (list.attendance ?? []).filter((a) => a.status === 'going').length,
      invited: (list.attendance ?? []).length,
    }))
    .filter((e) => e.start.getTime() <= horizon && new Date(e.list.endsAt ?? e.start).getTime() >= now.getTime() - DAY_MS)
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export interface GroupSummary {
  group: Group;
  lists: List[];
  openTasks: number;
}

export function groupSummaries(groups: Group[], byGroup: Map<string, List[]>): GroupSummary[] {
  return groups.map((group) => {
    const lists = byGroup.get(group._id) ?? [];
    return { group, lists, openTasks: lists.reduce((n, l) => n + (l.incompleteCount ?? 0), 0) };
  });
}
