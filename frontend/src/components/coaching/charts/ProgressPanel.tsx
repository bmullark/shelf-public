import type { ReactElement } from 'react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ClientExercisePoint } from '@indy-kitty/shared';
import { SERIES, SURFACE, GRID, axisTick, shortDate, compactNumber } from './chartTheme';
import styles from './Charts.module.css';

export type PointMetric = 'topWeight' | 'topReps' | 'e1rm' | 'volume';

interface ProgressPanelProps {
  points: ClientExercisePoint[];
  metric: PointMetric;
  /** Caption naming the measure (the y-axis carries no title). */
  label?: string;
  height: number;
  /** Panels sharing a syncId share the hover crosshair. */
  syncId?: string;
  /** Tooltip content; null keeps the crosshair without a tooltip box. */
  tooltip: ReactElement | null;
  showXAxis?: boolean;
}

/** One single-series line panel; stack several with a syncId for small multiples. */
export const ProgressPanel = ({ points, metric, label, height, syncId, tooltip, showXAxis = true }: ProgressPanelProps) => (
  <div>
    {label && <p className={styles.panelLabel}>{label}</p>}
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={points} syncId={syncId} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={GRID} />
        <XAxis
          dataKey="date"
          hide={!showXAxis}
          tickFormatter={shortDate}
          tick={axisTick}
          axisLine={false}
          tickLine={false}
          minTickGap={24}
        />
        <YAxis
          tick={axisTick}
          tickFormatter={compactNumber}
          axisLine={false}
          tickLine={false}
          width={48}
          domain={['auto', 'auto']}
          allowDecimals={metric !== 'topReps'}
        />
        <Tooltip cursor={{ stroke: GRID, strokeWidth: 1 }} content={tooltip ?? (() => null)} />
        <Area dataKey={metric} type="monotone" stroke="none" fill={SERIES} fillOpacity={0.1} isAnimationActive={false} />
        <Line
          dataKey={metric}
          type="monotone"
          stroke={SERIES}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          dot={{ r: 4, fill: SERIES, stroke: SURFACE, strokeWidth: 2 }}
          activeDot={{ r: 6, fill: SERIES, stroke: SURFACE, strokeWidth: 2 }}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  </div>
);
