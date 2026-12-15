import type { List, Task } from '@indy-kitty/shared';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Start of the week (Monday, UTC) containing `date`, as a YYYY-MM-DD string.
 * Mirrors `WeeklyPlan.getWeekStart` on the backend so the client and server
 * agree on which week a date belongs to. Weeks run Monday -> Sunday.
 */
export function computeWeekStart(date: Date = new Date()): string {
  const d = new Date(date.getTime());
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString().split('T')[0];
}

/**
 * Client-side fallback for which week a "plan your week" reminder refers to,
 * used only when the push payload omits `targetWeekStartDate`. Mirrors the
 * backend `computeTargetWeekStart`: the `sunday_evening` reminder fires on the
 * last day of the current week to plan the *upcoming* week, so it maps to next
 * week's Monday; `monday_morning` and the weekend reminder map to the current
 * week.
 */
export function weekStartForReminder(
  _type: string,
  reminderTime: string | undefined,
  now: Date = new Date()
): string {
  if (reminderTime === 'sunday_evening') {
    const next = new Date(now.getTime());
    next.setUTCDate(next.getUTCDate() + 1);
    return computeWeekStart(next);
  }
  return computeWeekStart(now);
}

export type DeadlineKind = 'list' | 'task';

export interface WeekDeadline {
  kind: DeadlineKind;
  id: string;
  title: string;
  /** ISO timestamp of the deadline. */
  date: string;
  /** Day of week the deadline falls on, 0 = Sunday … 6 = Saturday. */
  day: number;
}

/**
 * Dated Lists and Tasks whose deadline falls inside the week that starts on
 * `weekStart` (a YYYY-MM-DD Sunday). Returns them sorted earliest-first.
 *
 * `List.deadline` is an ISO/date string; `Task.deadline` is an epoch-millis
 * string. Done tasks and template tasks are ignored.
 */
export function getDeadlinesInWeek(
  lists: List[],
  tasks: Task[],
  weekStart: string
): WeekDeadline[] {
  const start = new Date(`${weekStart}T00:00:00.000Z`).getTime();
  const end = start + 7 * MS_PER_DAY; // exclusive

  const within = (ms: number): boolean => ms >= start && ms < end;
  const dayOf = (ms: number): number => new Date(ms).getUTCDay();

  const result: WeekDeadline[] = [];

  for (const list of lists) {
    if (!list.deadline) continue;
    const ms = new Date(list.deadline).getTime();
    if (Number.isNaN(ms) || !within(ms)) continue;
    result.push({ kind: 'list', id: list._id, title: list.name, date: new Date(ms).toISOString(), day: dayOf(ms) });
  }

  for (const task of tasks) {
    if (!task.deadline || task.isTemplate || task.state === 'done') continue;
    const ms = parseInt(task.deadline, 10);
    if (Number.isNaN(ms) || !within(ms)) continue;
    result.push({ kind: 'task', id: task._id, title: task.title, date: new Date(ms).toISOString(), day: dayOf(ms) });
  }

  result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return result;
}
