/** An in-progress session older than this is treated as abandoned. */
const RESUME_WINDOW_MS = 12 * 60 * 60 * 1000;

const resumeCutoff = (now = new Date()) => new Date(now.getTime() - RESUME_WINDOW_MS);

/** A log counts as done when it has a completed set (the player never sets `log.completed`). */
const isLogDone = (log) => !!log.completed || (log.sets || []).some((s) => s.completed);

/**
 * Progress for a session from its logs. `totalExercises` only grows (an exercise
 * added mid-workout), it is never replaced by the number of logs.
 */
function progressFromLogs(logs, totalExercises = 0) {
  const completed = logs.filter((l) => !l.skipped && isLogDone(l)).length;
  const skipped = logs.filter((l) => l.skipped).length;
  return {
    totalExercises: Math.max(totalExercises || 0, completed + skipped),
    completedExercises: completed,
    skippedExercises: skipped,
  };
}

module.exports = { RESUME_WINDOW_MS, resumeCutoff, isLogDone, progressFromLogs };
