import type { ExerciseLog, ExerciseSet } from '@indy-kitty/shared';

export interface ProgressPoint {
  date: string;
  /** Heaviest completed set's weight (0 for bodyweight). */
  weight: number;
  /** Reps on that set. */
  reps: number;
  /** RPE on that set, else the session's highest; null when none logged. */
  rpe: number | null;
}

const doneSets = (log: ExerciseLog): ExerciseSet[] => (log.skipped ? [] : log.sets.filter((s) => s.completed));

/** The heaviest completed set, more reps winning a tie. */
export const topSet = (sets: ExerciseSet[]): ExerciseSet | null =>
  sets.reduce<ExerciseSet | null>((best, s) => {
    if (!best) return s;
    const w = s.weight ?? 0;
    const bw = best.weight ?? 0;
    return w > bw || (w === bw && (s.reps ?? 0) > (best.reps ?? 0)) ? s : best;
  }, null);

/** One point per logged session, oldest first, for the weight / reps / RPE chart. */
export const progressPoints = (logs: ExerciseLog[]): ProgressPoint[] =>
  logs
    .map((log) => {
      const sets = doneSets(log);
      const top = topSet(sets);
      if (!top) return null;
      const rpes = sets.map((s) => s.rpe).filter((r): r is number => typeof r === 'number');
      return {
        date: log.createdAt,
        weight: top.weight ?? 0,
        reps: top.reps ?? 0,
        rpe: top.rpe ?? (rpes.length ? Math.max(...rpes) : null),
      };
    })
    .filter((p): p is ProgressPoint => p !== null)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

/** "+12% over 5 sessions" for the top-set weight, or null when it can't be said. */
export const weightTrend = (points: ProgressPoint[]): string | null => {
  if (points.length < 2) return null;
  const first = points[0].weight;
  const last = points[points.length - 1].weight;
  if (first <= 0) return null;
  const pct = Math.round(((last - first) / first) * 100);
  return `${pct >= 0 ? '+' : ''}${pct}% over ${points.length} sessions`;
};

/** "42.5 kg × 8 @ 7" style one-liner for a set; unit supplied by the caller. */
export const describeSet = (set: ExerciseSet, unit: string): string => {
  const parts = [set.weight ? `${set.weight} ${unit} ×` : null, `${set.reps ?? 0}`, set.rpe != null ? `@ RPE ${set.rpe}` : null];
  return parts.filter(Boolean).join(' ');
};

/** Exercises with at least one completed set, out of all logs in a session. */
export const completedCount = (logs: ExerciseLog[]): number => logs.filter((l) => doneSets(l).length > 0).length;

/** Headline numbers for a finished session's overview. */
export const sessionStats = (
  logs: ExerciseLog[],
  plannedExercises: number,
  durationMinutes: number | undefined,
  unit: string,
): { label: string; value: string }[] => {
  const sets = logs.flatMap(doneSets);
  const volume = sets.reduce((sum, s) => sum + (s.weight ?? 0) * (s.reps ?? 0), 0);
  return [
    durationMinutes ? { label: 'Duration', value: `${Math.round(durationMinutes)} min` } : null,
    { label: 'Exercises', value: `${completedCount(logs)}/${Math.max(plannedExercises, logs.length)}` },
    { label: 'Sets', value: String(sets.length) },
    volume > 0 ? { label: 'Volume', value: `${Math.round(volume).toLocaleString()} ${unit}` } : null,
  ].filter((s): s is { label: string; value: string } => s !== null);
};
