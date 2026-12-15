const { progressFromLogs, isLogDone, resumeCutoff, RESUME_WINDOW_MS } = require('./workoutSessionProgress');

const set = (completed = true) => ({ setNumber: 1, reps: 8, completed });

describe('isLogDone', () => {
  it('counts a log with a completed set, even without the log-level flag', () => {
    expect(isLogDone({ completed: false, sets: [set()] })).toBe(true);
  });

  it('counts the log-level flag', () => {
    expect(isLogDone({ completed: true, sets: [] })).toBe(true);
  });

  it('ignores a log with no completed sets', () => {
    expect(isLogDone({ completed: false, sets: [set(false)] })).toBe(false);
    expect(isLogDone({ sets: [] })).toBe(false);
  });
});

describe('progressFromLogs', () => {
  it('counts exercises with logged sets and keeps the planned total', () => {
    const logs = [{ sets: [set()] }, { sets: [set()] }, { sets: [] }];
    expect(progressFromLogs(logs, 5)).toEqual({ totalExercises: 5, completedExercises: 2, skippedExercises: 0 });
  });

  it('does not double-count a skipped log', () => {
    const logs = [{ skipped: true, sets: [set()] }, { sets: [set()] }];
    expect(progressFromLogs(logs, 3)).toEqual({ totalExercises: 3, completedExercises: 1, skippedExercises: 1 });
  });

  it('grows the total when an exercise was added mid-workout', () => {
    const logs = [{ sets: [set()] }, { sets: [set()] }, { sets: [set()] }];
    expect(progressFromLogs(logs, 2).totalExercises).toBe(3);
  });
});

describe('resumeCutoff', () => {
  it('is the resume window before now', () => {
    const now = new Date('2026-12-01T12:00:00Z');
    expect(now.getTime() - resumeCutoff(now).getTime()).toBe(RESUME_WINDOW_MS);
  });
});
