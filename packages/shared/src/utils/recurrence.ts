import type { RecurrenceType } from '../types';

/** How often a task repeats, as pickers list it. */
export const RECURRENCE_OPTIONS: Array<{ value: RecurrenceType; label: string }> = [
  { value: null, label: 'Not recurring' },
  { value: 'daily', label: 'Daily' },
  { value: 'every-other-day', label: 'Every other day' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'bi-weekly', label: 'Bi-weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'quarterly', label: 'Quarterly' },
  { value: 'bi-annually', label: 'Bi-annually' },
  { value: 'annually', label: 'Annually' },
];

export const recurrenceLabel = (value: RecurrenceType | undefined): string | null =>
  (value && RECURRENCE_OPTIONS.find((o) => o.value === value)?.label) || null;
