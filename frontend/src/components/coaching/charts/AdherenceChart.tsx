import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ClientProgressWeek } from '@indy-kitty/shared';
import { ChartFrame } from './ChartFrame';
import { ChartTooltip } from './ChartTooltip';
import { DataTable } from './DataTable';
import { SERIES, GRID, axisTick, shortDate } from './chartTheme';

const plural = (n: number) => `${n} workout${n === 1 ? '' : 's'}`;

export const AdherenceChart = ({ weekly }: { weekly: ClientProgressWeek[] }) => {
  const total = weekly.reduce((n, w) => n + w.sessions, 0);
  return (
    <ChartFrame
      title="Workouts per week"
      subtitle={`${plural(total)} completed in the last ${weekly.length} weeks`}
      chart={
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={weekly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="weekStart" tickFormatter={shortDate} tick={axisTick} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis allowDecimals={false} tick={axisTick} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              cursor={{ fill: 'var(--color-background-quaternary)' }}
              content={<ChartTooltip formatLabel={(l) => `Week of ${shortDate(l)}`} formatValue={plural} />}
            />
            <Bar dataKey="sessions" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      }
      table={
        <DataTable
          caption="Completed workouts per week"
          columns={['Week of', 'Workouts', 'Volume (kg)']}
          rows={weekly.map((w) => [shortDate(w.weekStart), w.sessions, Math.round(w.volume).toLocaleString()])}
        />
      }
    />
  );
};
