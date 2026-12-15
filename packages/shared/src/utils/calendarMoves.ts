import type { List, Task } from '../types';
import { dayKeyForValue } from './calendar';

const isEpoch = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) && String(n) === value.trim();
};

/**
 * Moves a stored date by whole local days, keeping its time of day (across DST too) and its
 * format: Task dates are epoch-ms strings, List dates ISO strings.
 */
export const shiftDays = (value: string, days: number): string => {
  const epoch = isEpoch(value);
  const d = new Date(epoch ? Number(value) : value);
  d.setDate(d.getDate() + days);
  return epoch ? String(d.getTime()) : d.toISOString();
};

/** Whole days from one 'YYYY-MM-DD' key to another. */
export const dayDelta = (from: string, to: string): number => {
  const utc = (key: string) => {
    const [y, m, d] = key.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((utc(to) - utc(from)) / 86400000);
};

/** The update that moves a task `days` days: deadline and start move together. */
export const taskMovePatch = (task: Pick<Task, 'deadline' | 'startTime'>, days: number): Pick<Task, 'deadline' | 'startTime'> => ({
  ...(task.deadline && { deadline: shiftDays(task.deadline, days) }),
  ...(task.startTime && { startTime: shiftDays(task.startTime, days) }),
});

/** The update that moves a dated list (event, project…) `days` days, keeping its length. */
export const listMovePatch = (list: Pick<List, 'deadline' | 'endsAt'>, days: number): { deadline?: string; endsAt?: string } => ({
  ...(list.deadline && { deadline: shiftDays(list.deadline, days) }),
  ...(list.endsAt && { endsAt: shiftDays(list.endsAt, days) }),
});

/**
 * A task deadline set to `day` ('YYYY-MM-DD'): an existing one keeps its time of day, a new one
 * is the start of that local day, and an empty `day` clears it.
 */
export const taskDeadlineOnDay = (current: string | null | undefined, day: string): string | null => {
  if (!day) return null;
  const from = dayKeyForValue(current);
  if (current && from) return shiftDays(current, dayDelta(from, day));
  const [y, m, d] = day.split('-').map(Number);
  return String(new Date(y, m - 1, d).getTime());
};
