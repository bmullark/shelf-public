// Platform-agnostic display + date helpers for recurring events (web + mobile).
// Occurrence expansion happens on the backend; these helpers only format and
// group what it returns, in the viewer's local time.

import type { EventOccurrence, EventSchedule, Task } from '../types';
import { dayKey } from './calendar';

/** JS day-of-week order (0 = Sunday), matching `EventSchedule.daysOfWeek`. */
export const JS_DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
/** Monday-first display order of JS weekday numbers (app week convention). */
export const MONDAY_FIRST_DAYS = [1, 2, 3, 4, 5, 6, 0];

/** The device's IANA timezone, falling back to UTC when Intl can't say. */
export const deviceTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

const pad = (n: number) => String(n).padStart(2, '0');

/** Local 'HH:mm' for an ISO instant. */
export const formatClock = (iso: string): string => {
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** "11:00–12:00" in local time. */
export const formatTimeRange = (occ: Pick<EventOccurrence, 'start' | 'end'>): string =>
  `${formatClock(occ.start)}–${formatClock(occ.end)}`;

/** "45 min" / "1 h" / "1 h 30". */
export const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m}`;
};

/** "Every Wed · 11:00 · 1 h" / "Every 2 weeks · Mon, Thu · 18:30 · 45 min". */
export const describeEventSchedule = (
  schedule: Pick<EventSchedule, 'daysOfWeek' | 'intervalWeeks' | 'startTime' | 'durationMinutes'>
): string => {
  const days = MONDAY_FIRST_DAYS.filter((d) => schedule.daysOfWeek.includes(d)).map((d) => JS_DAY_SHORT[d]);
  const every = schedule.intervalWeeks > 1 ? `Every ${schedule.intervalWeeks} weeks · ${days.join(', ')}` : `Every ${days.join(', ')}`;
  return `${every} · ${schedule.startTime} · ${formatDuration(schedule.durationMinutes)}`;
};

/** 'Today' / 'Tomorrow' / 'Wed 25 Nov' relative to `now`, in local time. */
export const relativeDayLabel = (when: string | Date, now: Date = new Date()): string => {
  const date = new Date(when);
  const key = dayKey(date);
  if (key === dayKey(now)) return 'Today';
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (key === dayKey(tomorrow)) return 'Tomorrow';
  const month = date.toLocaleDateString('en-GB', { month: 'short' });
  return `${JS_DAY_SHORT[date.getDay()]} ${date.getDate()} ${month}`;
};

/** Occurrences bucketed by the local day they start on, each bucket sorted by start. */
export const occurrencesByDay = (occurrences: EventOccurrence[]): Record<string, EventOccurrence[]> => {
  const out: Record<string, EventOccurrence[]> = {};
  for (const occ of occurrences) {
    const key = dayKey(new Date(occ.start));
    (out[key] ||= []).push(occ);
  }
  for (const key of Object.keys(out)) out[key].sort((a, b) => a.start.localeCompare(b.start));
  return out;
};

export const isActiveOccurrence = (occ: EventOccurrence): boolean => occ.status !== 'cancelled';

/** Local-day window [00:00, 23:59:59.999] as ISO strings, for occurrence queries. */
export const localDayRange = (date: Date): { from: string; to: string } => {
  const from = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const to = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return { from: from.toISOString(), to: new Date(to.getTime() - 1).toISOString() };
};

/** Window covering `days` local days starting at `start`'s local midnight. */
export const localRangeFrom = (start: Date, days: number): { from: string; to: string } => {
  const from = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const to = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days);
  return { from: from.toISOString(), to: new Date(to.getTime() - 1).toISOString() };
};

/**
 * Planning nudge for an occurrence with linked tasks, e.g.
 * "Piano lesson Wed 25 Nov 11:00 — nothing logged since last time. Time to prep?"
 * Null when the event has no linked tasks or is cancelled / already past.
 */
export const prepPromptText = (occ: EventOccurrence, now: Date = new Date()): string | null => {
  if (occ.linkedTasks.length === 0 || occ.status === 'cancelled') return null;
  if (new Date(occ.start).getTime() <= now.getTime()) return null;
  const when = `${relativeDayLabel(occ.start, now)} ${formatClock(occ.start)}`;
  const progress = occ.prepCompletions === 0
    ? 'nothing logged since last time. Time to prep?'
    : `prepped ${occ.prepCompletions}× since last time.`;
  return `${occ.event.title} ${when} — ${progress}`;
};

/** 'YYYY-MM-DD' local date key for `weekStart + offset` days (helper for move pickers). */
export const addDaysKey = (weekStart: Date, offset: number): string => {
  const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + offset);
  return dayKey(d);
};

/** Split a list's tasks into recurring events, open tasks and completed tasks. */
export const partitionListTasks = (tasks: Task[]) => {
  const events = tasks.filter((t) => t.eventSchedule);
  const regular = tasks.filter((t) => !t.eventSchedule);
  return {
    events,
    incomplete: regular.filter((t) => t.state !== 'done'),
    completed: regular.filter((t) => t.state === 'done'),
  };
};

/** Linked-task counts per event id (for "· 2 linked"). */
export const linkedCountsByEvent = (tasks: Task[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const t of tasks) {
    if (t.linkedEvent) counts[t.linkedEvent] = (counts[t.linkedEvent] ?? 0) + 1;
  }
  return counts;
};
