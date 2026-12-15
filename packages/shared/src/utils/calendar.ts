// Platform-agnostic date math for the calendar view (used by web + mobile).
// The calendar is a *view* over dated Lists + dated Tasks; these helpers build
// the month grid and bucket dated items onto local calendar days.

import type { EventOccurrence, List, Task } from '../types';
import { deadlineDate } from './deadline';

export interface CalendarDay {
  /** Local date key 'YYYY-MM-DD'. */
  key: string;
  date: Date;
  /** Day-of-month number (1–31). */
  day: number;
  /** False for the leading/trailing days that belong to an adjacent month. */
  inCurrentMonth: boolean;
  isToday: boolean;
}

export interface CalendarDayItems {
  lists: List[];
  tasks: Task[];
  /** Non-cancelled recurring-event occurrences starting that day. */
  occurrences: EventOccurrence[];
}

// Local 'YYYY-MM-DD' key for a date (uses local time, not UTC).
export const dayKey = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Key for an ISO / epoch value, bucketed by the viewer's local day. Returns
// null when the value is missing or unparseable.
export const dayKeyForValue = (value?: string | null): string | null => {
  // Epoch-ms strings (Task.deadline / startTime) vs ISO strings (List.deadline).
  const date = deadlineDate(value);
  return date ? dayKey(date) : null;
};

// The visible 6×7 month grid, weeks starting Monday (app convention). `month`
// is 0-indexed. Always returns 42 days so the grid height is stable.
export const getMonthGrid = (year: number, month: number, today = new Date()): CalendarDay[] => {
  const firstOfMonth = new Date(year, month, 1);
  // JS getDay(): 0=Sun … 6=Sat. Shift so Monday is the first column.
  const leading = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - leading);
  const todayKey = dayKey(today);

  const days: CalendarDay[] = [];
  for (let i = 0; i < 42; i += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    days.push({
      key: dayKey(date),
      date,
      day: date.getDate(),
      inCurrentMonth: date.getMonth() === month,
      isToday: dayKey(date) === todayKey,
    });
  }
  return days;
};

// ISO from/to that spans the visible grid, for the calendar range query.
export const monthGridRange = (year: number, month: number): { from: string; to: string } => {
  const grid = getMonthGrid(year, month);
  const first = grid[0].date;
  const last = grid[grid.length - 1].date;
  const from = new Date(first.getFullYear(), first.getMonth(), first.getDate(), 0, 0, 0, 0);
  const to = new Date(last.getFullYear(), last.getMonth(), last.getDate(), 23, 59, 59, 999);
  return { from: from.toISOString(), to: to.toISOString() };
};

const MAX_SPAN_DAYS = 62;

// Local day keys a dated list covers: its start day through its `endsAt` day
// (capped, so a bad end date can't flood the grid).
export const listDayKeys = (list: Pick<List, 'deadline' | 'endsAt'>): string[] => {
  const start = dayKeyForValue(list.deadline);
  if (!start) return [];
  const end = dayKeyForValue(list.endsAt);
  if (!end || end <= start) return [start];
  const [y, m, d] = start.split('-').map(Number);
  const keys: string[] = [];
  for (let i = 0; i < MAX_SPAN_DAYS; i += 1) {
    const key = dayKey(new Date(y, m - 1, d + i));
    keys.push(key);
    if (key === end) break;
  }
  return keys;
};

// 'YYYY-MM-DD' + optional 'HH:mm' (local) → ISO, as list `deadline` / `endsAt` are stored.
// All-day (or no time) is local midnight.
export const listDateISO = (day: string, time?: string | null, allDay = false): string => {
  const [y, m, d] = day.split('-').map(Number);
  if (allDay || !time) return new Date(y, m - 1, d).toISOString();
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
};

// Bucket dated lists (on every day from `deadline` to `endsAt`), dated tasks (by `deadline` ||
// `startTime`) and active event occurrences (by `start`) onto local day keys.
export const bucketByDay = (
  lists: List[],
  tasks: Task[],
  occurrences: EventOccurrence[] = []
): Record<string, CalendarDayItems> => {
  const buckets: Record<string, CalendarDayItems> = {};
  const ensure = (key: string): CalendarDayItems => {
    if (!buckets[key]) buckets[key] = { lists: [], tasks: [], occurrences: [] };
    return buckets[key];
  };

  for (const list of lists) {
    for (const key of listDayKeys(list)) ensure(key).lists.push(list);
  }
  for (const task of tasks) {
    const key = dayKeyForValue(task.deadline) ?? dayKeyForValue(task.startTime);
    if (key) ensure(key).tasks.push(task);
  }
  for (const occ of occurrences) {
    if (occ.status === 'cancelled') continue;
    ensure(dayKey(new Date(occ.start))).occurrences.push(occ);
  }
  return buckets;
};

export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const MONTH_LABELS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** The event lists happening on `date` (local), multi-day ones included, earliest first. */
export const eventListsOn = <T extends Pick<List, 'type' | 'deadline' | 'endsAt'>>(lists: T[], date: Date): T[] => {
  const key = dayKey(date);
  return lists
    .filter((l) => l.type === 'event' && listDayKeys(l).includes(key))
    .sort((a, b) => String(a.deadline).localeCompare(String(b.deadline)));
};

/**
 * Whether an event is over: past its end, or (with no end) dated before today.
 * Mirrors the backend's `finishedEventFilter`; finished events are archived.
 */
export const isFinishedEvent = (list: Pick<List, 'type' | 'deadline' | 'endsAt'>, now: Date = new Date()): boolean => {
  if (list.type !== 'event' || !list.deadline) return false;
  if (list.endsAt) return new Date(list.endsAt) < now;
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  return new Date(list.deadline) < startOfToday;
};

const clock = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** An event's time on a day's schedule: "19:00–23:00", "19:00" or "All day". */
export const eventTimeLabel = (event: Pick<List, 'allDay' | 'deadline' | 'endsAt'>): string => {
  if (event.allDay || !event.deadline) return 'All day';
  return event.endsAt ? `${clock(event.deadline)}–${clock(event.endsAt)}` : clock(event.deadline);
};
