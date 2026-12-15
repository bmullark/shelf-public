// Pure aggregation of a client's workout sessions + exercise logs into the
// progress payload the trainer's client page charts. No DB access.

const DAY_MS = 24 * 60 * 60 * 1000;

// Monday 00:00 UTC of the week containing `date`.
function weekStart(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  const offset = (d.getUTCDay() + 6) % 7;
  return new Date(d.getTime() - offset * DAY_MS);
}

// Epley estimated one-rep max.
const epley = (weight, reps) => (reps > 0 ? weight * (1 + reps / 30) : 0);

const round = (n, dp = 1) => Math.round(n * 10 ** dp) / 10 ** dp;

const completedSets = (log) => (log.sets || []).filter((s) => s.completed !== false && (s.reps || s.weight));

const logVolume = (log) => completedSets(log).reduce((sum, s) => sum + (s.weight || 0) * (s.reps || 0), 0);

// Logs are keyed to the prescribed slot; when swapped, the substitute is what
// was actually performed.
function performedName(log) {
  const ref = log.substitutedExercise || log.exercise;
  return (ref && typeof ref === 'object' && ref.title) || null;
}

function buildWeekly(sessions, logsBySession, weeks, now) {
  const start = weekStart(new Date(now.getTime() - (weeks - 1) * 7 * DAY_MS));
  const buckets = Array.from({ length: weeks }, (_, i) => ({
    weekStart: new Date(start.getTime() + i * 7 * DAY_MS).toISOString(),
    sessions: 0,
    volume: 0,
  }));
  for (const session of sessions) {
    const index = Math.floor((weekStart(session.startTime) - start) / (7 * DAY_MS));
    if (index < 0 || index >= weeks) continue;
    buckets[index].sessions += 1;
    const logs = logsBySession.get(String(session._id)) || [];
    buckets[index].volume += logs.reduce((sum, l) => sum + logVolume(l), 0);
  }
  return buckets.map((b) => ({ ...b, volume: round(b.volume) }));
}

function buildExerciseSeries(sessions, logsBySession) {
  const series = new Map();
  const ordered = [...sessions].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  for (const session of ordered) {
    for (const log of logsBySession.get(String(session._id)) || []) {
      const name = performedName(log);
      const sets = completedSets(log);
      if (!name || sets.length === 0) continue;

      const topWeight = Math.max(...sets.map((s) => s.weight || 0));
      // Reps on the heaviest set (most reps wins a tie) — pairs with topWeight.
      const topReps = Math.max(...sets.filter((s) => (s.weight || 0) === topWeight).map((s) => s.reps || 0));
      const e1rm = Math.max(...sets.map((s) => epley(s.weight || 0, s.reps || 0)));
      const point = {
        date: new Date(session.startTime).toISOString(),
        topWeight: round(topWeight),
        topReps,
        volume: round(logVolume(log)),
        e1rm: round(e1rm),
        reps: sets.reduce((sum, s) => sum + (s.reps || 0), 0),
      };
      if (!series.has(name)) series.set(name, []);
      series.get(name).push(point);
    }
  }

  return [...series.entries()]
    .map(([name, points]) => ({ name, points }))
    .sort((a, b) => b.points.length - a.points.length || a.name.localeCompare(b.name));
}

function buildClientProgress({ sessions, logs, weeks = 12, now = new Date() }) {
  const completed = sessions.filter((s) => s.status === 'completed');
  const logsBySession = new Map();
  for (const log of logs) {
    const key = String(log.workoutSession);
    if (!logsBySession.has(key)) logsBySession.set(key, []);
    logsBySession.get(key).push(log);
  }

  const rpes = completed.map((s) => s.overallRPE).filter((r) => typeof r === 'number');
  const last = completed.reduce((acc, s) => (!acc || new Date(s.startTime) > new Date(acc) ? s.startTime : acc), null);
  const since30 = now.getTime() - 30 * DAY_MS;

  return {
    summary: {
      completedSessions: completed.length,
      sessionsLast30Days: completed.filter((s) => new Date(s.startTime).getTime() >= since30).length,
      lastSessionAt: last ? new Date(last).toISOString() : null,
      averageRpe: rpes.length ? round(rpes.reduce((a, b) => a + b, 0) / rpes.length) : null,
      totalVolume: round(logs.reduce((sum, l) => sum + logVolume(l), 0)),
    },
    weekly: buildWeekly(completed, logsBySession, weeks, now),
    exercises: buildExerciseSeries(completed, logsBySession),
  };
}

module.exports = { buildClientProgress, weekStart, epley };
