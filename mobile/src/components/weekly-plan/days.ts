export interface WeekDay {
  /** JS day-of-week: 0 = Sunday … 6 = Saturday (matches WeeklyPlanItem.estimatedDay). */
  index: number;
  name: string;
  short: string;
}

/**
 * Days in display order — weeks run Monday -> Sunday. Each entry keeps its JS
 * day-of-week `index` so `estimatedDay` values and `Date.getUTCDay()`
 * comparisons stay valid; only the presentation order is Monday-first.
 */
export const DAYS_OF_WEEK: readonly WeekDay[] = [
  { index: 1, name: 'Monday', short: 'Mon' },
  { index: 2, name: 'Tuesday', short: 'Tue' },
  { index: 3, name: 'Wednesday', short: 'Wed' },
  { index: 4, name: 'Thursday', short: 'Thu' },
  { index: 5, name: 'Friday', short: 'Fri' },
  { index: 6, name: 'Saturday', short: 'Sat' },
  { index: 0, name: 'Sunday', short: 'Sun' },
] as const;

const DAY_BY_INDEX = new Map(DAYS_OF_WEEK.map((d) => [d.index, d]));

/** Look up a day by its JS day-of-week index (0 = Sunday … 6 = Saturday). */
export const dayByIndex = (index: number): WeekDay | undefined => DAY_BY_INDEX.get(index);

/** JS day-of-week index of the first day of the week (Monday). */
export const FIRST_DAY_INDEX = DAYS_OF_WEEK[0].index;

/** Local-midnight Date for a 'YYYY-MM-DD' week start (event queries use local days). */
export const localWeekStart = (weekStartDate: string): Date => {
  const [y, m, d] = weekStartDate.split('-').map(Number);
  return new Date(y, m - 1, d);
};
