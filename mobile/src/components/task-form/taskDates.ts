/** Date helpers for the task form ("Today", "Tomorrow", "Wed 3 Dec"). */

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

export const isToday = (date: Date, now: Date = new Date()): boolean => startOfDay(date) === startOfDay(now);

export const formatTaskDate = (date: Date, now: Date = new Date()): string => {
  if (isToday(date, now)) return 'Today';
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  if (startOfDay(date) === tomorrow.getTime()) return 'Tomorrow';
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
};
