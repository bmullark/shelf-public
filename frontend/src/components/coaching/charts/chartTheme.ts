/**
 * Single-series chart colours. `--color-primary-500` (#8b5cf6) was validated with
 * the dataviz palette script against the dark card surface (#2b2858): lightness
 * band, chroma and ≥3:1 contrast all pass. Text never uses the series colour.
 */
export const SERIES = 'var(--color-primary-500)';
export const SURFACE = 'var(--color-background-primary)';
export const GRID = 'var(--color-border-light)';
export const AXIS_TEXT = 'var(--color-text-tertiary)';

export const axisTick = { fill: AXIS_TEXT, fontSize: 12 };

export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Clean, compact y-axis ticks: 950 → "950", 12500 → "12.5K". */
export const compactNumber = (n: number) =>
  new Intl.NumberFormat(undefined, { notation: n >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(n);
