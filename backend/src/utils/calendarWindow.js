// Helpers for the calendar range read. Task `deadline` / `startTime` are stored
// as epoch-millisecond strings (see Task model), so range filtering happens in
// JS after fetching a user's dated tasks rather than in the Mongo query.

// Parse an epoch-ms string (or number) to a millisecond number, or null.
const toMillis = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

// True when `value` (epoch-ms string) falls within [fromMs, toMs] inclusive.
const isEpochInWindow = (value, fromMs, toMs) => {
  const ms = toMillis(value);
  if (ms === null) return false;
  return ms >= fromMs && ms <= toMs;
};

// Filter dated tasks to those whose `deadline` or `startTime` lands in the
// window. Returns the tasks unchanged (the caller decides the shape).
const tasksInWindow = (tasks, fromMs, toMs) =>
  tasks.filter(
    (t) =>
      isEpochInWindow(t.deadline, fromMs, toMs) ||
      isEpochInWindow(t.startTime, fromMs, toMs)
  );

module.exports = { toMillis, isEpochInWindow, tasksInWindow };
