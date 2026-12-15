import { useMemo, useState } from 'react';
import { getMonthGrid, monthGridRange, MONTH_LABELS } from '@indy-kitty/shared';

/** Which month is showing, its 6-week grid, the query range, and stepping between months. */
export function useMonthCursor(start = new Date()) {
  const [cursor, setCursor] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const { year, month } = cursor;
  const days = useMemo(() => getMonthGrid(year, month), [year, month]);
  const range = useMemo(() => monthGridRange(year, month), [year, month]);
  const today = new Date();
  return {
    year,
    month,
    label: `${MONTH_LABELS[month]} ${year}`,
    days,
    range,
    isCurrent: year === today.getFullYear() && month === today.getMonth(),
    step: (delta: number) => {
      const next = new Date(year, month + delta, 1);
      setCursor({ year: next.getFullYear(), month: next.getMonth() });
    },
    goToday: () => setCursor({ year: today.getFullYear(), month: today.getMonth() }),
  };
}

export type MonthCursor = ReturnType<typeof useMonthCursor>;
