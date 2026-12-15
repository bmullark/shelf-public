// Pure data for the showcase seed (docs/deployment/local-setup.md). All
// content is invented for the demo: no real people, programmes or trainer material.

const DAY_MS = 24 * 60 * 60 * 1000;

const PEOPLE = {
  alex: { key: 'alex', name: 'Alex Morgan', email: 'alex@example.com' },
  sam: { key: 'sam', name: 'Sam Okafor', email: 'sam@example.com' },
  jordan: { key: 'jordan', name: 'Jordan Reyes', email: 'jordan@example.com' },
};

/** A second coaching client who hasn't accepted yet (no account). */
const PENDING_CLIENT = { name: 'Priya Shah', email: 'priya@example.com', goals: 'Build a running base for a 10k' };

const SHOWCASE_EMAILS = Object.values(PEOPLE).map((p) => p.email).concat(PENDING_CLIENT.email);

// `setGroup` pairs exercises into a superset (mobile `buildBlocks`).
const PROGRAMME = {
  name: 'Foundations: Strength & Conditioning',
  description: 'Three full-body sessions a week. Add a little weight when every set feels like RPE 7 or less.',
  sessions: [
    {
      title: 'Session A: Lower body',
      exercises: [
        { title: 'Goblet Squat', sets: 3, reps: '10', rest: 90, startKg: 16 },
        { title: 'Romanian Deadlift', sets: 3, reps: '8', rest: 90, startKg: 40 },
        { title: 'Walking Lunge', sets: 3, reps: '10', rest: 60, startKg: 10, setGroup: 'A' },
        { title: 'Plank', sets: 3, reps: '40s', rest: 60, setGroup: 'A' },
        { title: 'Calf Raise', sets: 2, reps: '15', rest: 45, startKg: 20 },
      ],
    },
    {
      title: 'Session B: Upper body',
      exercises: [
        { title: 'Push-up', sets: 3, reps: '12', rest: 60 },
        { title: 'Dumbbell Row', sets: 3, reps: '10', rest: 60, startKg: 18 },
        { title: 'Overhead Press', sets: 3, reps: '8', rest: 90, startKg: 25, setGroup: 'B' },
        { title: 'Band Pull-apart', sets: 3, reps: '15', rest: 45, setGroup: 'B' },
        { title: 'Dead Bug', sets: 3, reps: '10', rest: 45 },
      ],
    },
    {
      title: 'Session C: Full body',
      exercises: [
        { title: 'Trap Bar Deadlift', sets: 4, reps: '5', rest: 120, startKg: 70 },
        { title: 'Dumbbell Bench Press', sets: 3, reps: '8', rest: 90, startKg: 20 },
        { title: "Farmer's Carry", sets: 3, reps: '40s', rest: 60, startKg: 24 },
        { title: 'Mountain Climber', sets: 3, reps: '30s', rest: 45 },
      ],
    },
  ],
};

/** Midnight UTC `days` from `now`, plus `hour` hours. */
function dayAt(now, days, hour = 0, minute = 0) {
  const d = new Date(now);
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() + days * DAY_MS + (hour * 60 + minute) * 60 * 1000);
}

/** YYYY-MM-DD (UTC). */
const dateKey = (date) => new Date(date).toISOString().slice(0, 10);

/** Monday 00:00 UTC of the week containing `date`. */
function weekStart(date) {
  const d = dayAt(date, 0);
  return new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY_MS);
}

/**
 * Past completed sessions, oldest first: A, B, C, A, B over the last ~2 weeks,
 * the latest two days ago. The next session is therefore C.
 */
function workoutHistory(now, { sessionCount = PROGRAMME.sessions.length, daysAgo = [13, 11, 8, 6, 2] } = {}) {
  return daysAgo.map((ago, i) => ({
    sessionIndex: i % sessionCount,
    occurrence: Math.floor(i / sessionCount),
    startTime: dayAt(now, -ago, 7, 0),
    durationMinutes: 48 + (i % 3) * 6,
  }));
}

/** Logged sets for one exercise; weight rises 2.5 kg each time the session repeats. */
function loggedSets(exercise, occurrence) {
  const timed = /s$/.test(exercise.reps);
  const reps = parseInt(exercise.reps, 10);
  const weight = exercise.startKg ? exercise.startKg + occurrence * 2.5 : undefined;
  return Array.from({ length: exercise.sets }, (_, i) => ({
    setNumber: i + 1,
    reps: timed ? reps : Math.max(1, reps - (i === exercise.sets - 1 ? 1 : 0)),
    weight,
    rpe: Math.min(9, 6 + i),
    completed: true,
  }));
}

module.exports = {
  DAY_MS,
  PEOPLE,
  PENDING_CLIENT,
  SHOWCASE_EMAILS,
  PROGRAMME,
  dayAt,
  dateKey,
  weekStart,
  workoutHistory,
  loggedSets,
};
