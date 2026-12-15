# Workout Session Resume

> Status: **done** (Dec 2026), apart from starting a brand-new session offline (below).
> The design as built is in [Workouts](../features/workout.md#reopening-a-session).
> Related: [Workouts](../features/workout.md) · [Data models](../architecture/data-models.md)

## Reported behaviour

1. Leaving the workout player by accident, then tapping the workout again in Today's
   plan, starts a **new, empty** log although a session is still in progress.
2. Re-opening a session from Workout history and logging more sets saves them as
   **set 1** (overwriting what was logged), so the record reads wrongly.
3. On completion the summary only lists exercises logged **since re-opening**.
4. Workout history shows completed workouts as **0/n exercises**.

## Root causes

| # | Cause | Where |
|---|---|---|
| 1 | Every start path calls `POST /workouts/sessions`, which always creates a new `WorkoutSession`. Nothing looks for an `in_progress` session for the same session (day) Task. | `useTrainingProgramme.start`, `WorkoutDayScreen.handleStartWorkout`, `routes/workouts.js` |
| 2 | The player's position and set rows live only in React state, plus an AsyncStorage draft (`workout_progress_<id>`). The draft covers single-exercise blocks only: superset state (`supersetSavedState`) is never persisted, and the draft is lost on reinstall or another device. Set rows are numbered by row index (`setNumber = i + 1`), and `POST /exercise-logs/:id/sets` upserts by `setNumber`, so an empty row 1 overwrites the server's set 1. The player never reads the sets already stored on the server. | `ActiveWorkoutScreen`, `useWorkoutProgressPersistence`, `useSingleBlockLogging`, `SupersetPlayer` |
| 3 | The summary is built from `completedExerciseLogs`, which is in-memory state filled only by "Next" presses in the current mount. | `ActiveWorkoutScreen` → `WorkoutSummaryView` |
| 4 | `updateProgress()` counts `ExerciseLog.completed`, a log-level flag the mobile player never sets (see the note in `ExerciseLog.js`). It also overwrites `totalExercises` with the number of logs, so the denominator drifts. | `models/WorkoutSession.js` |
| — | History opens **any** session (including completed or abandoned ones) in the live player, which is how #2 happens in practice. | `WorkoutHistoryScreen` |

## Plan

The server is the source of truth for what has been logged. Local storage only holds
inputs that haven't been sent yet.

### Backend

- **Resume instead of duplicate.** `POST /workouts/sessions` first looks for the
  user's `in_progress` session for that `workoutDayId` started in the last 12 hours.
  If found it returns `200 { session, resumed: true }`; otherwise `201` as now. One
  rule covers every entry point (Today card, session screen, history).
- **Stale sessions.** An `in_progress` session older than 12 hours is marked
  `abandoned` when a new one starts (and by a lazy check on `GET /sessions`).
- **Progress counts.** `updateProgress()`:
  - An exercise counts as done when its log has at least one completed set, or
    when `log.completed` is set.
  - `skipped` is unchanged.
  - `totalExercises` is set at creation from the session's exercises and only
    grows when an exercise is added mid-workout. It is never replaced by the
    number of logs.
- **Backfill.** A one-off script recomputes `completedExercises` and
  `totalExercises` for existing sessions.
- **Tests.** Resume vs. create, stale abandon, progress counting with set-only
  logs, and the backfill's pure function.

### Mobile player

- **Hydrate from the server.** `GET /workouts/sessions/:id` already populates
  `exerciseLogs`. A pure `hydrateWorkoutProgress(blocks, logs)` (in `utils/`, unit
  tested) returns:
  - set rows pre-filled from logged sets, matched by `setNumber`;
  - logged rows marked as saved;
  - the first block with unlogged sets, as the starting position;
  - superset round and position, plus log ids.

  Local AsyncStorage drafts are merged on top only for rows the server doesn't
  have yet.
- **Set numbering.** Rows map to `setNumber` by position, so once row 1 is
  pre-filled from the server, the next entry naturally becomes set 2. A saved row
  can be edited (which updates it) but is never cleared by an empty input.
- **Summary from the server.** On completion, refetch the session and build
  `WorkoutSummaryView` from `session.exerciseLogs` (with substitutions resolved
  through `resolveLoggedExercise`). Remove the in-memory `completedExerciseLogs`.
- **Read-only past sessions.** *Done (Dec 2026):* `WorkoutSessionDetailScreen`
  shows completed and abandoned sessions from the server's logs, and history only
  opens `in_progress` sessions in the player. Still to do: the **Resume** label.
- **Today card.** `useTrainingProgramme` asks for an in-progress session
  (`status: 'in_progress', limit: 1`). When one is found the button reads
  **Resume session** and goes straight to it; the start call then resumes anyway.
- **Split `ActiveWorkoutScreen`** (441 lines) as part of this: move the
  single-block player into `components/workout/SingleExercisePlayer.tsx` and the
  state into a `WorkoutPlayerProvider` (Context + `useReducer`, as with
  `task-form`) seeded by `hydrateWorkoutProgress`. Split `WorkoutHistoryScreen`
  (463 lines) at the same time.

### Docs

Update `docs/features/workouts.md` (resume rules, history detail) and
`api-reference.md` (`POST /workouts/sessions` → `resumed`).

## Acceptance checks

1. Start a session, log 2 sets of exercise 1, kill the app, then tap the Today
   card. It reads "Resume session" and opens on exercise 1 with sets 1–2 filled and
   the cursor on set 3.
2. Do the same mid-superset; the player resumes on the same round and exercise.
3. Complete after resuming; the summary lists every exercise logged in the
   session.
4. History shows "3/3 exercises" for a fully logged session; tapping it opens the
   read-only detail.
5. An `in_progress` session from yesterday doesn't hijack today's start; it shows
   as abandoned in history.

## Still open: starting a new session offline

Reopening, logging and finishing all work with no connection. *Starting* a
session the phone has never opened still needs one, because:

- the set queue and the draft are keyed by the server's session id;
- the session's exercises must be fetched once.

To close the gap:
- generate a client id (`local-<uuid>`) and queue the `POST /workouts/sessions`;
- remap queued sets to the real id on drain;
- cache programme sessions' exercises when Today or the programme screen loads.
