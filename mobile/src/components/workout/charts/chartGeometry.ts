export interface PlotPoint {
  index: number;
  x: number;
  y: number;
}

/**
 * Screen positions for a series in a `width`×`height` box (y grows down).
 * Nulls are gaps; the y range pads a flat series so it sits mid-panel.
 */
export function plotPoints(values: (number | null)[], width: number, height: number, pad = 6): PlotPoint[] {
  const present = values.filter((v): v is number => v !== null);
  if (present.length === 0 || width <= 0) return [];
  let min = Math.min(...present);
  let max = Math.max(...present);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const innerH = height - pad * 2;
  return values.flatMap((v, index) =>
    v === null
      ? []
      : [{ index, x: values.length > 1 ? pad + index * step : width / 2, y: pad + innerH - ((v - min) / (max - min)) * innerH }],
  );
}

/** SVG path through the points; a gap starts a new segment. */
export function linePath(points: PlotPoint[]): string {
  return points
    .map((p, i) => `${i === 0 || points[i - 1].index !== p.index - 1 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
}

/** Index of the series point nearest a tap at `x`. */
export function nearestIndex(count: number, width: number, x: number, pad = 6): number {
  if (count <= 1) return 0;
  const step = (width - pad * 2) / (count - 1);
  return Math.min(count - 1, Math.max(0, Math.round((x - pad) / step)));
}
