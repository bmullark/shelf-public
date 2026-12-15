// Pure: one workout session → per-exercise "prescribed vs performed" breakdown
// for the trainer's session page. No DB access.

const SECTION_ORDER = { warmup: 0, exercise: 1, cooldown: 2 };

const round = (n, dp = 1) => Math.round(n * 10 ** dp) / 10 ** dp;
const idOf = (ref) => (ref && ref._id ? String(ref._id) : ref ? String(ref) : null);
const titleOf = (ref) => (ref && typeof ref === 'object' ? ref.title || null : null);

const doneSets = (sets) => sets.filter((s) => s.completed !== false && (s.reps || s.weight));

function prescriptionOf(task) {
  const w = task?.metadata?.workout || {};
  return {
    sets: w.sets ?? null,
    reps: w.reps ?? null,
    rpe: w.rpe ?? null,
    tempo: w.tempo ?? null,
    restSeconds: w.restSeconds ?? null,
  };
}

// Label exercises A1/A2/B1 by setGroup within the main section; warm-up and
// cool-down rows are numbered.
function labelRows(rows) {
  const counters = new Map();
  return rows.map((row) => {
    const key = row.section === 'exercise' && row.setGroup ? row.setGroup : row.section;
    const n = (counters.get(key) || 0) + 1;
    counters.set(key, n);
    const label = row.section === 'exercise' && row.setGroup ? `${row.setGroup}${n}` : String(n);
    return { ...row, label };
  });
}

function buildSessionBreakdown({ session, exercises, logs }) {
  const logBySlot = new Map(logs.map((l) => [idOf(l.exercise), l]));

  const rows = [...exercises]
    .sort((a, b) => {
      const sa = SECTION_ORDER[a.metadata?.workout?.type] ?? 1;
      const sb = SECTION_ORDER[b.metadata?.workout?.type] ?? 1;
      return sa - sb || (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
    })
    .map((task) => {
      const log = logBySlot.get(String(task._id));
      logBySlot.delete(String(task._id));
      return { task, log };
    });
  // Logs whose prescribed slot was later removed from the session still count.
  for (const log of logBySlot.values()) rows.push({ task: log.exercise, log });

  const breakdown = labelRows(
    rows.map(({ task, log }) => {
      const sets = (log?.sets || [])
        .map((s) => ({
          setNumber: s.setNumber,
          weight: s.weight ?? null,
          reps: s.reps ?? null,
          rpe: s.rpe ?? null,
          completed: s.completed !== false,
        }))
        .sort((a, b) => a.setNumber - b.setNumber);
      const done = doneSets(sets);
      const substitute = log?.substitutedExercise ? titleOf(log.substitutedExercise) : null;
      const status = !log ? 'not_logged' : log.skipped ? 'skipped' : done.length ? 'done' : 'not_logged';
      return {
        id: idOf(task) || idOf(log),
        name: substitute || titleOf(task) || 'Exercise',
        prescribedName: substitute ? titleOf(task) : null,
        section: task?.metadata?.workout?.type || 'exercise',
        setGroup: task?.metadata?.workout?.setGroup || null,
        prescription: prescriptionOf(task),
        sets,
        status,
        skipReason: log?.skipReason || null,
        notes: log?.notes || null,
        volume: round(done.reduce((sum, s) => sum + (s.weight || 0) * (s.reps || 0), 0)),
        topWeight: done.length ? Math.max(...done.map((s) => s.weight || 0)) : null,
      };
    })
  );

  const allDone = breakdown.flatMap((e) => doneSets(e.sets));
  return {
    session: {
      _id: idOf(session),
      startTime: session.startTime,
      endTime: session.endTime ?? null,
      duration: session.duration ?? null,
      status: session.status,
      overallRPE: session.overallRPE ?? null,
      notes: session.notes || null,
      mood: session.metadata?.mood || null,
    },
    totals: {
      volume: round(breakdown.reduce((sum, e) => sum + e.volume, 0)),
      sets: allDone.length,
      reps: allDone.reduce((sum, s) => sum + (s.reps || 0), 0),
      exercisesDone: breakdown.filter((e) => e.status === 'done').length,
      exercisesTotal: breakdown.length,
    },
    exercises: breakdown,
  };
}

module.exports = { buildSessionBreakdown };
