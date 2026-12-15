/**
 * `Task.deadline` is stored as an epoch-ms string ("1765756800000"); some older rows hold ISO.
 * Returns the Date, or null when there's no usable deadline.
 */
export const deadlineDate = (deadline: string | number | null | undefined): Date | null => {
  if (deadline === null || deadline === undefined || deadline === '') return null;
  const date = typeof deadline === 'number' || /^-?\d+$/.test(deadline) ? new Date(Number(deadline)) : new Date(deadline);
  return Number.isNaN(date.getTime()) ? null : date;
};

/** Epoch ms of a deadline, or Infinity when there is none (sorts last). */
export const deadlineTime = (deadline: string | number | null | undefined): number =>
  deadlineDate(deadline)?.getTime() ?? Infinity;
