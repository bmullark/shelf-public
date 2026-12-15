import { useMemo, useState } from 'react';
import type { ClientExercisePoint, ClientExerciseSeries } from '@indy-kitty/shared';
import { FilterChips, uiStyles as ui } from '../../ui';
import { ChartFrame } from './ChartFrame';
import { ChartTooltip } from './ChartTooltip';
import { DataTable } from './DataTable';
import { ProgressPanel } from './ProgressPanel';
import { shortDate } from './chartTheme';
import styles from './Charts.module.css';

type View = 'weightReps' | 'e1rm' | 'volume';
const VIEWS: Record<View, string> = { weightReps: 'Weight & reps', e1rm: 'Est. 1RM', volume: 'Volume' };
const VIEW_BY_LABEL = Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [v, k as View]));

const kg = (v: number) => `${v.toLocaleString()} kg`;
const pct = (first: number, last: number, n: number) =>
  n > 1 && first > 0 ? ` (${last >= first ? '+' : ''}${Math.round(((last - first) / first) * 100)}% over ${n} sessions)` : '';

function subtitle(view: View, name: string, points: ClientExercisePoint[]) {
  const first = points[0];
  const last = points[points.length - 1];
  if (view === 'weightReps') {
    return `${name} · top set ${kg(last.topWeight)} × ${last.topReps}${pct(first.topWeight, last.topWeight, points.length)}`;
  }
  return `${name} · ${VIEWS[view]}: ${kg(last[view])}${pct(first[view], last[view], points.length)}`;
}

const weightRepsRows = (d: Record<string, unknown>) => [
  { label: 'Top set', value: kg(Number(d.topWeight)) },
  { label: 'Reps', value: String(d.topReps) },
];

export const ExerciseProgressChart = ({ exercises }: { exercises: ClientExerciseSeries[] }) => {
  const weighted = useMemo(() => exercises.filter((e) => e.points.some((p) => p.topWeight > 0)), [exercises]);
  const [name, setName] = useState<string | null>(null);
  const [view, setView] = useState<View>('weightReps');
  const series = weighted.find((e) => e.name === name) ?? weighted[0];

  if (!series) {
    return (
      <ChartFrame
        title="Exercise progress"
        chart={<p className={ui.muted}>Weighted sets will chart here once the client logs them.</p>}
        table={<p className={ui.muted}>No data yet.</p>}
      />
    );
  }

  const { points } = series;
  const tooltip = (rows: typeof weightRepsRows | null) => (
    <ChartTooltip formatLabel={shortDate} formatValue={kg} formatRows={rows ?? undefined} />
  );

  return (
    <ChartFrame
      title="Exercise progress"
      subtitle={subtitle(view, series.name, points)}
      controls={
        <>
          <select className={styles.select} aria-label="Exercise" value={series.name} onChange={(e) => setName(e.target.value)}>
            {weighted.map((e) => (
              <option key={e.name} value={e.name}>
                {e.name} ({e.points.length})
              </option>
            ))}
          </select>
          <FilterChips
            label="Metric"
            options={Object.values(VIEWS)}
            value={VIEWS[view]}
            onChange={(v) => v && setView(VIEW_BY_LABEL[v])}
            showAll={false}
          />
        </>
      }
      chart={
        view === 'weightReps' ? (
          <>
            <ProgressPanel
              points={points}
              metric="topWeight"
              label="Top set weight (kg)"
              height={180}
              syncId="exercise-progress"
              tooltip={tooltip(weightRepsRows)}
              showXAxis={false}
            />
            <ProgressPanel
              points={points}
              metric="topReps"
              label="Reps on top set"
              height={130}
              syncId="exercise-progress"
              tooltip={null}
            />
          </>
        ) : (
          <ProgressPanel points={points} metric={view} height={240} tooltip={tooltip(null)} />
        )
      }
      table={
        <DataTable
          caption={`${series.name} by session`}
          columns={['Date', 'Top set (kg)', 'Reps on top set', 'Est. 1RM (kg)', 'Volume (kg)', 'Total reps']}
          rows={points.map((p) => [shortDate(p.date), p.topWeight, p.topReps, p.e1rm, p.volume, p.reps])}
        />
      }
    />
  );
};
