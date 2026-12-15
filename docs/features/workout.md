# Workout Tracking

## Overview

The workout feature lets users follow structured exercise programmes, log set-by-set performance, and track progress over time. Trainers can build programmes and share them with clients; clients share session data back.

---

## Data Hierarchy

```
List (type: workout)           ← Workout Programme (e.g. "Phase 1")
  └─ Task (workout day)        ← "Day 1: Lower Body"
        └─ Task (exercise)     ← "Squat — 4×8 @ 3010 tempo"
               └─ ExerciseLog  ← Set 1: 100kg × 8 reps, RPE 7
               └─ ExerciseLog  ← Set 2: 100kg × 7 reps, RPE 8
```

A `WorkoutSession` ties together all `ExerciseLog` entries for one training session.

---

## Models

### Task.metadata.workout

Exercise tasks carry an extended metadata block:

| Field | Type | Example |
|---|---|---|
| `exerciseId` | String | `"A1"` |
| `setGroup` | String | `"Set A"` |
| `category` | String | `"lower_body"` |
| `type` | String enum | `warmup` · `exercise` · `cooldown` |
| `sets` | String | `"4"` or `"3-4"` |
| `reps` | String | `"8"` or `"Max."` |
| `tempo` | String | `"3010"` or `"X"` (explosive) |
| `rest` | String | `"90\""` |
| `rpe` | String | `"8"` |
| `isTimed` | Boolean | |
| `durationString` | String | `"5min"` |
| `restSeconds` | Number | Parsed rest in seconds |
| `notes` | String[] | Coaching cues |
| `perSet` | `{ reps, tempo, rpe }[]` | Per-set prescription when sets differ (spreadsheet import); `reps`/`rpe` hold the `"12/10/8"` summary |
| `tempoBreakdown` | Object | `{ eccentric, bottomPause, concentric, topPause }` |

### WorkoutSession

See [Data Models — WorkoutSession](../architecture/data-models.md#workoutsession).

Key fields: `status` (`in_progress` · `completed` · `abandoned`), `overallRPE`, `personalRecords[]`.

### ExerciseLog

See [Data Models — ExerciseLog](../architecture/data-models.md#exerciselog).

Stores per-set data: `weight`, `reps`, `rpe`, `completed`, timestamp.

---

## UI Flow

### Starting a Workout

1. User opens a workout programme (List, type=`workout`)
2. Selects a workout phase → selects a day
3. Taps "Start Workout" (Today card, plan item or session screen, all via `useStartWorkout`) → `POST /api/workouts/sessions`
4. Enters the **Active Workout** view

**Resuming.** The server returns the user's unfinished session for that day
(started within 12 hours) instead of creating a second one. Every entry point
labels its button **Resume session** when one exists
(`useOpenWorkoutSession`, or `isResuming` from `useTrainingProgramme`).
Workout history marks it *In progress*; tapping it opens the player.

With no connection, `useStartWorkout` reopens the session this phone last had
open for that day (`workout_active_sessions` in AsyncStorage, same 12-hour
window). Starting a brand-new session still needs a connection, because sets are
queued against a server session id.

### Active Workout View

The player (`mobile/src/screens/ActiveWorkoutScreen.tsx`, a loader over
`components/workout/player/`) walks the day as a
sequence of **blocks**. Exercises are grouped into blocks by `buildBlocks()`:
consecutive exercises that share a `setGroup` letter become a **superset**
block; everything else (warm-ups, lone letters, ungrouped exercises) is a
**single** block. Progress and the header count blocks, not raw exercises.

**Single block (one exercise):**
- Current exercise shown with parameters (sets, reps, tempo, RPE target, instructions)
- Input fields per set: weight and reps (or duration for timed exercises)
- Tapping **Next** logs all filled sets (empty inputs are silently skipped — no zeros)
- A big **Start Rest** button starts a manual countdown using `restSeconds`. The
  countdown runs in the **rest bar** pinned under the header (see
  [Rest timer](#rest-timer)), so inputs stay editable and the user can move on
  to the next exercise while resting
- **Timed exercises** (`duration`, or reps like `"45s"`) open a **full-screen
  overlay** on Start Timer: 3-2-1 count-in, then a huge countdown with a
  progress ring, pause/resume and Finish. When the clock runs out (or on
  Finish) the seconds worked are filled into "Seconds completed"
- Navigate to next/previous block; inputs are preserved when navigating back
- End session: `PATCH /api/workouts/sessions/:id` with `status: 'completed'`

**Superset block (A1/A2 …):** see [Supersets / Circuits](#supersets--circuits).

### Session actions menu

The **⋯** button (top-right of the header) opens a bottom-sheet modal with actions that would otherwise clutter the screen. Available actions:

| Action | When shown | Behaviour |
|---|---|---|
| **Skip this exercise** | Single blocks only | Marks the block skipped, advances without logging zeros. A banner appears if the user navigates back to it. |
| **Swap exercise** | Single blocks only | Opens `ExercisePicker`; applies a session-only substitute (see below). |
| **Revert to \<original\>** | Only when swapped | Removes the substitution. |
| **Add exercise** | Always | Appends a new single block after all programme blocks and jumps to it. |
| **Round timer** | Always | Opens the [Round Timer](round-timer.md) (e.g. for a finisher circuit). |
| **Abandon workout** | Always | Confirms, then `PATCH /api/workouts/sessions/:id` with `status: 'abandoned'`. |

### Swapping an exercise (in-gym, session-only)

Picking a substitute via **Swap exercise** applies a **session-only override**:
the substitute's name/description is shown (in the player header **and the
end-of-workout summary**, via `resolveLoggedExercise`) and the original's video
is hidden, but the **slot's prescription (sets/reps/rest) is preserved** and
set-logging still runs against the original slot. The saved programme is never
mutated — this is the "the rack's taken / this gym has no barbell" case, and it
protects trainer-authored plans.

State lives in the player's `substitutions` map (original slot `_id` →
substitute template). It is saved in the on-device draft and restored from
the server's logs (`substitutedExercise`) when the session is reopened.

**Backend attribution.** Swapping (or reverting) persists to the session's
`ExerciseLog` via `POST …/exercises/:exerciseId/log { substitutedExerciseId }`
(sent immediately, and replayed with the offline set queue so it survives a
flaky gym connection). The log stays keyed to the prescribed slot; the swap is
recorded in `ExerciseLog.substitutedExercise`. This drives history:

- `getRecentHistory(X)` returns sessions where `X` was prescribed **or** where `X`
  stood in as a substitute, so the swap shows in both exercises' histories — the
  athlete sees "last time the machine was taken I did Y" and a PT reviewing the
  plan sees the deviation. `ExerciseHistoryScreen` labels each with a *Swapped to
  Y* / *Substitute for Z* badge (`getSwapContext`, `utils/exerciseSwap.ts`).
- `getPersonalBest(X)` / average performance only count sessions whose sets are
  really `X`'s (prescribed-and-not-swapped, or performed as a substitute), so a
  swapped-away session's weights never pollute `X`'s numbers
  (`ExerciseLog.performanceMatch` / `reflectsExercise`).

History filters on a completed **set** rather than the log-level `completed` flag,
which the mobile player never sets (only the web `ExerciseLogging` flow does) —
without this, mobile-logged sessions never appeared in history.

Swaps work identically inside superset blocks: each member has its own swap
action (the *Repeat* icon in the exercise header), and its logs carry the same
`substitutedExerciseId` attribution as a single exercise. See
[Supersets / Circuits](#supersets--circuits).

### Supersets / Circuits

When the CSV labels exercises `A1`, `A2`, `B1`, `B2`… those sharing a letter are
performed as a superset. `SupersetPlayer` (`mobile/src/components/SupersetPlayer.tsx`)
drives the block **round by round**:

```
Round 1:  A1 set → Start Rest (A1.restSeconds, short)
          A2 set → Start Rest (A2.restSeconds, longer)
Round 2:  A1 set → rest → A2 set → rest
…repeat for the prescribed number of sets (the max across the group)
```

Each exercise's own `restSeconds` feeds its rest. Rest is **manual** and runs
in the session-wide rest bar, so during the rest the user can tap **Next** to
look at (and set up for) A2 while A1's rest keeps counting — identical to the
single-block flow.

**State persistence:** `SupersetPlayer` accepts `savedState / onStateChange` props
so the player can keep the full round state (`SupersetProgress`: inputs,
`round`, `pos`, logged sets, log IDs) in `supersetState[blockIndex]`. This is
saved in the draft, so leaving the block, closing the app or reopening the
session returns to the same round and exercise.

**Concurrency guard:** `goNext` is guarded by `isAdvancingRef` to prevent
double-taps from firing concurrent `persistCurrentSet` calls and corrupting the
`round` / `pos` state machine.

**Swaps:** `SupersetPlayer` receives the `substitutions` map plus `onRequestSwap`
/ `onRevertSwap` callbacks; the picker and swap state stay owned by
`WorkoutPlayer` (single source of truth, single `ExercisePicker`). The
header shows the substitute's name and every logged/queued set carries
`substituteIdFor(substitutions, exercise._id)`, so superset swaps get the same
backend attribution as single exercises.

### Shared player components

To keep resting and logging consistent across both flows, the player is built
from reusable pieces in `mobile/src/components/workout/`:

| Component | Responsibility |
|---|---|
| `RestControl` | Big "Start Rest" button → starts the session rest timer (`useRestTimer`) |
| `timer/RestTimerProvider` | Context + `useReducer` rest state (`restTimerReducer`); wraps the whole player so rest survives exercise navigation |
| `timer/RestBar` | Rest countdown pinned under the header: label (`then A2`), time, +15s, Skip |
| `timer/TimedSetOverlay` | Full-screen count-in + countdown for a timed set |
| `timer/BigTimerDisplay`, `TimerRing`, `TimerButton` | Glanceable clock + ring + large controls (shared with the Round Timer) |
| `DurationExercisePanel` | Timed-exercise card: target, Start Timer, seconds completed, Next Set |
| `WorkoutProgressHeader` / `WorkoutActionSheet` / `WorkoutStatusView` | Header + progress, ⋯ session menu, loading/error states |
| `SetInputRow` | One set's weight / reps / RPE inputs |
| `ExerciseHeader` | Title + video / history / info actions |
| `PreviousPerformance` | "This session" + "Last session" tables (built from `SetHistoryTable`) |
| `superset/useSupersetSetLogging`, `superset/SwapNotice` | Superset set persistence (online or queued) and the "Swapped from X · Revert" line |
| `ExerciseInfoModal` | Prescription + notes bottom sheet |
| `WorkoutNavBar` | Fixed Previous / Next bar |
| `WorkoutSummaryView` | Finish screen when offline: the whole session from this device's state, sync indicator |
| `SkipWarningModal` | Confirmation when tapping Next with some sets empty |

**Player structure (`components/workout/player/`):**

| File | Role |
|---|---|
| `WorkoutPlayerContext` | `WorkoutPlayerProvider` + `useWorkoutPlayer`. A `useReducer` over `workoutPlayerReducer`, seeded by `hydrateWorkoutProgress`. Saves the draft after every change and owns sync and complete/abandon. |
| `WorkoutPlayer` | Progress header, the current block's player, session menu and pickers. |
| `SingleExercisePlayer` | One exercise's set rows; reads everything from context. |

Hooks:
- `useSingleBlockLogging`: sends or queues a single block's sets.
- `useExerciseSubstitutions`: swaps and pickers, stored in the player state.
- `useWorkoutCompletion`: complete or abandon.
- `useWorkoutSync`: offline drain.

Block grouping is `utils/workoutBlocks.ts`.

### Reopening a session

`ActiveWorkoutScreen` reads the draft (`workout_progress_<sessionId>`) and refetches
the session, then calls `hydrateWorkoutProgress(programmeBlocks, logs, draft)`
(`utils/`, unit tested):

- Set rows are pre-filled from logged sets by `setNumber`. Set 3 is then the
  next empty row, and an empty row never overwrites set 1.
- Rows typed on this device win over the server; the server fills the rest.
- The player opens on the draft's block, or else on the first block that isn't
  fully logged. Supersets resume on the first round and exercise without a
  logged set.
- Exercises added mid-workout and swaps are restored from the logs.

The draft also stores the session's exercises and `workoutDayId`. With no
connection, the player opens from the draft alone.

Hydration runs once. After that the player stays mounted
(`utils/workoutScreenView.ts`, unit tested): each logged set refetches the
session, and swapping in a loading view during that refetch would remount the
player and reset it to the first-open snapshot.

### Rest timer

Rest is anchored to a wall-clock end time, so it is correct after the app is
backgrounded. Cues: a beep on each of the last 3 seconds, then a bell
("Rest over — go!") — the bar turns orange for the final seconds and teal when
done, then clears. Audio mixes over the user's music and plays on silent (see
[Round Timer → background behaviour](round-timer.md#background-behaviour)); the
same background mechanism rings the end-of-rest bell when the app is not in
the foreground.

### Building & editing a workout (mobile)

`WorkoutBuilderScreen` is a thin **create-vs-edit dispatcher** over one reusable
`WorkoutBuilderForm`. Both flows share the same UI pieces in
`mobile/src/components/workout/builder/`:

| Component | Responsibility |
|---|---|
| `WorkoutBuilderForm` | The whole form (meta + sections + modals); mounted with an `initial` state to edit, or empty to create. Persistence is delegated to an `onSubmit` prop |
| `useWorkoutBuilder` | Holds all draft state + add/remove/update/superset handlers; seedable with an existing workout |
| `WorkoutMetaFields` | Name / description / type selector / circuit settings |
| `SectionEditor` | One section (warmup / main / cooldown) with its rows + "Add exercise" |
| `BuilderExerciseRow` | A single exercise row (params + superset / edit / remove) |
| `ExercisePicker` | **Searchable, equipment-filterable** bank picker + inline "create exercise" |
| `ExerciseEditorModal` | Per-exercise sets / reps / rest / RPE / notes editor |
| `WorkoutTypeModal` | Standard (sets & reps) vs circuit (timed) |

**Create** maps `getState()` through the shared `buildWorkoutPayload` (see
[single canonical shape](#metadataworkout--single-canonical-shape-resolved)) to
create a workout list + exercise Tasks.

**Edit** (route param `workoutDayId`, reached via the **Edit** button on
`WorkoutDayScreen`) loads the day's child exercise Tasks, reverses them into
builder sections with `parseWorkoutSections`, then on save uses `diffWorkoutTasks`
to reconcile — creating new exercises, updating changed ones, and deleting removed
ones as children of the day. All three mapping helpers live in
`packages/shared/src/workout-builder.ts` and are unit-tested (round-trip +
diff) in `frontend/src/components/WorkoutBuilder/workoutEdit.test.ts`.

**The day overview is a clean read-out** — `WorkoutDayScreen` composes reusable
`mobile/src/components/workout/day/` pieces (`WorkoutDayHeader` / `StartWorkoutBar`
in `WorkoutDayChrome`, `DaySection`, `DayExerciseRow`). Sections with no exercises
(often warmup or cooldown) are **not rendered**, and there are no per-section add
buttons: adding and reordering happen in the **Edit** builder, one tap away in the
header. A session with no exercises shows a one-line "Tap Edit" hint. The overview
keeps **inline swap** (per-card, see below), via `useUpdateTaskMutation`. The
builder's per-section add uses the shared `components/workout/AddExerciseButton`
(also used by the task form's workout review).

**Overview presentation:**
- Each exercise renders as an `ExerciseCard` built on the shared **`Accordion`**
  primitive (`@indy-kitty/ui-primitives`) — the single source of truth for
  accordion styling. It uses the primitive's **`card`** variant (leading icon +
  optional trailing meta + chevron toggle). The task-selector category accordions
  (`CategoryTaskPicker` / `ListGroupedTaskPicker`) now render through the same
  primitive + variant, and the Today-screen pinned lists use its default `surface`
  variant — so header height, border, padding, and the chevron are locked to one
  place and updating the primitive updates them all (only the surface colour differs
  per surface, via `containerStyle`). The card shows a
  dumbbell icon, the exercise's primary muscle group as meta, and (on the overview's
  secondary background) overrides the surface to the solid primary colour for
  legibility. Sets/reps, tempo, instructions, video, and the **Swap** /
  **View history** actions are all hidden until the card is expanded. `ExerciseCard`
  is composed from small pieces (`ExerciseParameters`, `ExerciseDetails`).
- **Swap** (inside the expanded card) opens the shared `ExercisePicker`; selecting
  a movement calls `buildSwappedExercisePayload` (`packages/shared/src/workout-builder.ts`),
  which preserves the prescription + slot (`sets/reps/rest/rpe`, `setGroup`,
  `exerciseId`, section `type`, tempo) and adopts the new movement's identity
  (`title`, template `type`, `description`, `muscleGroups`, `equipment`, `videoUrl`,
  `notes`), then `updateTask`s in place. Lets a user change an exercise without
  re-entering its parameters.
- **Supersets** (consecutive exercises sharing a `setGroup` letter, grouped by
  `groupBySuperset` in `day/supersetGrouping.ts`) render inside a single **pink**
  container (`theme.colors.accent.highlightSoft` fill + `accent.highlight` edge)
  with a "Superset" label and a small gap between members, so the linked run reads
  as one unit.
- The per-section **Add exercise** action uses the shared `Button` primitive
  (`secondary` variant) rather than a bespoke dashed control.

**Reordering (Edit Session builder)** — drag-to-reorder was moved off the overview
into `WorkoutBuilderForm` → `SectionEditor`. Rows keep their exact display; a
**hold-and-drag** (long-press) on a row lifts it and reorders within its section,
committing to `useWorkoutBuilder.reorderExercises` (persisted on save via the
existing `diffWorkoutTasks` → `setGroup`-letter ordering). `DraggableList` supports
both a `'handle'` and a `'longPress'` `activation`, and gives **live feedback** —
sibling rows shift out of the way as the dragged row moves over their slots. Note
the backend already sorts a day's exercises by `setGroup`/`exerciseId`, so the
builder's order is the canonical one everywhere.

**Instructions vs Description** — a card can show both **Instructions**
(`metadata.workout.notes`, coaching cues for this prescription) and **Description**
(the task/template `description`, what the movement is). Conceptually distinct, but
some importers duplicate them, writing the same `notes` array into both. `ExerciseDetails` therefore only renders Description when it differs from the
joined notes, so identical text isn't shown twice.

**Entry points for create:**
- `CreateListWizardScreen` — picking the **Workout** type and tapping Next mounts
  `WorkoutBuilderForm` inline (replacing the generic task steps), restoring the
  "create a list of type workout → builder" flow.
- `WorkoutListScreen` — a **New** header button and an empty-state
  **Create Workout Program** CTA deep-link into the wizard preset to the workout
  type (`CreateListWizard { initialType: 'workout' }`).
- `CreateTaskScreen` / `CategoryTaskPicker` — "Build Custom Workout" (existing).

The `ExercisePicker` derives equipment from the seeded template `description`
(`"… Equipment: barbell."`) via `parseEquipment` — directly supporting "what can I
do with the equipment this gym has?".

**+ New exercise** sits in the picker's header (web: next to the search), and a
search with no match offers **Create "…"**, named from the search, so creating one
never means scrolling past the whole bank. The create form (`NewExerciseForm`) assigns
muscle groups through
`MuscleGroupSelect` (a searchable multi-select over the bank's existing groups,
`muscleGroupSelectUtils.ts`) rather than free-text — this stops typo duplicates
(e.g. "tricep" vs "triceps") that would otherwise fragment the muscle-group
filter. A brand-new group can still be added deliberately when nothing matches.
Every `onCreateExercise` consumer (builder, day editor, **and the active-session
swap/add flow**) forwards the selected `muscleGroups`/`equipment` to
`createExercise`. The picker's `ScrollView`s use
`automaticallyAdjustKeyboardInsets` so the create inputs stay above the keyboard.

### Editing a programme (mobile)

A programme is a list of sessions, and a session is a list of exercises; both
can be edited. On `WorkoutPhaseScreen` (composed from
`components/workout/programme/ProgrammeHeader` + `SessionCard`), **Edit** opens
`ProgrammeEditScreen` (route `ProgrammeEdit { phaseId }`):

- **Name** and **Description** (the description shows under the programme's header).
- **Sessions**: move up/down, remove (undoable until saved), and edit a session's
  exercises in the builder. **+ Add session** opens the builder for a new session.
- Changes are held in a draft (`programmeDraft.ts`: reducer + `programmeSaveOps`)
  and written together on **Save** by `useProgrammeEditor`: `PUT /lists/:id` for
  name/description, `PUT /tasks/:id { sortOrder }` for the new order, and
  `PATCH /tasks/:id/archive` for removed sessions (completion history is kept).
  Sessions are only renumbered when the order changed, so older programmes whose
  sessions all sit at sort order 0 aren't rewritten. Back with unsaved changes asks
  before discarding.
- A new session from **Add session** gets the next sort order, so it lands at the end.

Editing a session (**Edit** on `WorkoutDayScreen`) saves its name, description and
exercise counts as well as its exercises.

**Who can edit.** `canEditProgramme(list, userId)` in
`packages/shared/src/utils/programmes.ts` (mirrored on the server in
`backend/src/utils/programmeAccess.js`): owners and admins, members of a shared
programme, and a client on their copy of a coach's programme unless the coach has
locked it (`assignment.clientCanEdit: false`, not settable yet). Without it, Edit,
Add session, delete and swap are hidden. See
[trainer-portal.md](trainer-portal.md#programme-assignment--per-client-copy).

### Exercise video

Exercise videos (YouTube or Google Drive links in `metadata.workout.videoUrl`)
play **inline** via `mobile/src/components/VideoPlayer.tsx` — both in the player
and in the `ExerciseCard` preview on `WorkoutDayScreen` (no more linking out to a
browser). The player is a 16:9 box sized to its container (`aspectRatio`, not
the window width). `utils/videoSource.ts` decides how each link plays:

- **YouTube** → embed in a full-bleed `<iframe>` inside a WebView.
- **Google Drive** → streamed into the **native player** (`expo-av` `Video`)
  from `drive.usercontent.google.com/download?id=…&confirm=t`. Drive's
  `/preview` page lays out for a desktop viewport, which on Android overflowed
  the WebView (clipped frame, dark overlay, controls off-screen). If the native
  stream errors or doesn't load within 15s (e.g. a file Drive won't serve
  directly), it falls back to the `/preview` iframe.
- **Direct files** (`.mp4`, `.mov`, `.m3u8` …) → native player.

Drive files must be shared "Anyone with the link".

### Finished session overview

`WorkoutSessionDetailScreen` (`WorkoutSessionDetail { sessionId }`) is a read-only
overview of a finished session built from the server's `session.exerciseLogs`:
headline stats (duration, exercises done/planned, sets, volume via
`sessionStats`) and each exercise's sets (`components/workout/history/SessionLogCard`).
Tapping an exercise opens its progress in `ExerciseHistoryScreen`. It opens from a
**completed workout on Today's plan** (the card's *View summary*) and from **Workout
history** for completed or abandoned sessions; only in-progress sessions open the
live player. Finishing a workout online also lands here (`navigation.replace`), so
the summary lists every exercise in the session, not only those logged since the
player was reopened.

### Exercise History

Before performing a set, users see a **Last session** table for that exercise (set, weight, reps, RPE): every set from the most recent *other* session, kept on screen for every set so the same set can be compared when changing weight or reps. In a superset the current set's row is highlighted, and a **This session** table above it lists the sets already logged today. `lastSessionLog` (shared, `packages/shared/src/utils/workoutLogs.ts`) skips the in-progress session, which appears in `recentLogs` as soon as one set is logged.

The web player (`ActiveWorkout` → `ExerciseLogging`) shows the same two tables (`frontend/src/components/ExerciseLogging/SetHistoryTable.tsx`): **This session** with an Edit button per set, and **Last session** with the set being logged highlighted. They replaced the "Show Last Workout" toggle and the plain completed-sets list.

A dedicated **`ExerciseHistoryScreen`** (`mobile/src/screens/ExerciseHistoryScreen.tsx`) shows the full session timeline for any exercise:
- A **progress chart**: the top set per session as three stacked panels (weight,
  reps, RPE) sharing one tap-to-inspect crosshair, like the trainer portal's linked
  panels (`components/workout/charts/`, data from `utils/exerciseProgress.progressPoints`,
  geometry in the tested `chartGeometry`). Sessions where the exercise was swapped
  away are left out.
- Personal best (max weight, reps, volume)
- Chronological list of sessions with every completed set, including RPE
- Accessible via the **View history** action *inside the expanded exercise card* on
  `WorkoutDayScreen`, and the history icon (⊙) in `ActiveWorkoutScreen`

**API endpoint used:** `GET /api/workouts/exercises/:exerciseId/details`  
**RTK hook:** `useGetExerciseDetailsQuery(exerciseId)`

> **`personalBest` shape:** each of `weight` / `reps` / `volume` is a
> `PersonalBestRecord` object (`{ value, … }`), **not** a bare number — the `value`
> field holds the metric. Render `personalBest.<metric>.value` (see the
> `PersonalBestRecord` type in `packages/shared/src/types-workout.ts`); rendering
> the object directly crashes React Native with "Objects are not valid as a React
> child".

---

### Programme page on web

`/lists/:id` for a `workout` list renders `WorkoutProgrammeView`
(`frontend/src/components/WorkoutProgramme/`): numbered session cards (name, description,
exercise count) that open `/workouts/day/:id`, "Programme from {coach}" on an assigned copy,
and **Edit programme** (`/programmes/:id`) for coaches allowed to edit it. The Workouts page
opens programmes here.

### Building on web (trainer portal)

Trainers build programmes on web with a drag-and-drop builder, import coaching
spreadsheets, and assign per-client copies — see
[Trainer Portal](trainer-portal.md). The builder edits through the same shared
`parseWorkoutSections` / `diffWorkoutTasks` mapping; `ExerciseDraft.carried` keeps
fields the builder doesn't edit (video, `perSet`, equipment, original `"8/9/10"`
RPE / `60"` rest labels) intact through an edit — previously saving an edited
session stripped them.

---

## Offline Support

The workout player is designed to work through gym connectivity loss without
interrupting the user.

### Session progress persistence

The player saves a `WorkoutDraft` (shared type) to AsyncStorage after every
change, under `workout_progress_<sessionId>` (`utils/workoutDraft.ts`). It holds:

- set rows and superset state;
- the current block and skipped blocks;
- swaps and added exercises;
- the session's exercises and `workoutDayId`.

On reopen, the draft is merged with the server's logs (see *Reopening a
session*). The session therefore survives restarts, force-closes and a whole
workout without signal.

The draft is cleared when the workout is completed or abandoned.

### Offline set queue

When a `logSet` or `getOrCreateLog` API call fails (no connection), the set
data is written to an **offline queue** in `AsyncStorage`
(`workout_pending_set_logs`). The user sees no error — the workout advances
normally. A small `"N offline"` label in the header indicates queued sets.

**Queue mechanics (`mobile/src/utils/workoutOfflineQueue.ts`):**
- Entries are keyed by `exerciseId + setNumber`; re-queuing the same slot
  replaces the previous entry (last value wins)
- The queue is shared across both single-exercise and superset flows
- `enqueueSetLog({ sessionId, exerciseId, setNumber, weight, reps, rpe })`
- Finishing offline adds `enqueueCompletion({ sessionId, workoutDayId, endTime })`
  (`workout_pending_completions`)

**Drain logic (`mobile/src/hooks/useWorkoutSync.ts`):**
- Mounted app-wide (`WorkoutOfflineSync` in `AppNavigator`) and in the player.
  Queued data therefore syncs after the player has closed. One module-level lock
  means only one drain runs at a time.
- Drains on mount and whenever the app transitions to `active` (AppState)
- Drains sequentially (in order); stops on first network failure and leaves the
  rest; drops an entry the server rejects with a 4xx
- `getOrCreateLog` is called per entry (idempotent) to obtain the log ID, then
  `logSet` is called (also idempotent — upserts by `setNumber`)
- Queued completions are sent only once that session has no queued sets left.
  They `PATCH` `status: completed` with the original `endTime`, so duration is
  right. Today's plan item is ticked if the workout finished today.

**Post-workout:**
- *Online:* the finish replaces the player with `WorkoutSessionDetail`.
- *Offline:* `WorkoutSummaryView` lists the whole session from this device's
  state (`localWorkoutSummary`) and shows `"Syncing offline sets…"` or `"N sets
  pending sync"`.
- *Abandon:* works offline too. The server closes the session once the 12-hour
  window passes.

### Session progress counts

`WorkoutSession.updateProgress()` uses `utils/workoutSessionProgress.js`:

- An exercise counts as done when its log has a completed set. The player
  never sets `log.completed`, which is why history showed "0/n".
- `totalExercises` is the planned count from session creation. It only grows if
  more exercises were logged than planned.

Run `node src/scripts/backfill-workout-session-progress.js [--dry-run]` once to fix
existing sessions and close stale in-progress ones.

---

## Rest Timer

The active player uses `RestControl` (`mobile/src/components/workout/RestControl.tsx`):

- A big, easy-to-hit **Start Rest** button (manual start — the user taps it when they finish a set)
- Counts down from the exercise's `restSeconds`
- Set inputs remain editable while resting
- Skip rest at any time
- Self-contained: given a changing `key`, it resets between sets/exercises

The same component is used by both the single-exercise and superset flows, so rest behaves identically everywhere.

---

## Tempo Notation

Tempo strings follow the format `ECTP` (Eccentric · Bottom pause · Concentric · Top pause):

| Tempo | Meaning |
|---|---|
| `3010` | 3s lower, 0s pause, 1s lift, 0s pause |
| `X` | Explosive (as fast as possible) |
| `2020` | 2s lower, 0s pause, 2s lift, 0s pause |

Parsed into `tempoBreakdown` at import time.

---

## Importing Workout Data

```bash
cd backend
# Exercise bank + three starter programmes for an account
node src/scripts/seed-exercise-bank.js you@example.com
# Demo accounts with a coach programme and logged history
SHOWCASE_PASSWORD='…' node src/scripts/seedShowcase.js
```

Coaches import their own programmes from a spreadsheet on the web (Programmes → **Import spreadsheet**, backed by `backend/src/utils/programmeSheet/`).

---

## Web Parity

The web app is the intended surface for **personal trainers** to build and assign
programmes (see [Web Workout Builder plan](../future/web-workout-builder.md)).

**Current web status:**

| Capability | Web status |
|---|---|
| View programmes / days / exercises | ✅ `WorkoutListView`, `WorkoutDayDetail` |
| Active session player | ✅ `ActiveWorkout` (+ `ExerciseCard`, `ExerciseLogging`, `RestTimer`) |
| Session history | ✅ `WorkoutHistory` |
| **Build a workout** | ✅ `frontend/src/components/WorkoutBuilder/` — route `/workouts/new`, CTA in `WorkoutListView` |
| Theme parity with mobile | ✅ `@indy-kitty/theme` adopted on web via `themeToCssVars` bridge (`frontend/src/theme/`) |

> **Store wiring (resolved):** the web store now registers the `@indy-kitty/shared`
> api as its single slice (`frontend/src/app/store.ts`); all legacy `services/api`
> consumers were migrated to shared. See
> [monorepo → Current adoption state](../architecture/monorepo.md#current-adoption-state).

### `metadata.workout` — single canonical shape (resolved)

Both builders now emit the **canonical player shape** via one shared mapping:
`buildWorkoutPayload` in `packages/shared/src/workout-builder.ts`
(re-exported from `@indy-kitty/shared`). It produces string `sets/reps/rpe/rest`
(+ numeric `restSeconds`), `setGroup` letters, `exerciseId` like `"A1"`, `notes[]`,
and crucially `type: 'exercise'` for the main section (the backend groups
`type === 'exercise'` into the player's *main* bucket).

| Consumer | Source of the mapping |
|---|---|
| **Web builder** (`frontend/src/components/WorkoutBuilder/`) | imports `buildWorkoutPayload` from shared (local `types.ts` / `buildWorkoutPayload.ts` are thin re-export shims) |
| **Mobile builder** (`mobile/src/screens/WorkoutBuilderScreen.tsx`) | `handleSave` maps its builder state → `WorkoutBuilderState` → `buildWorkoutPayload` |

The shared builder model (`WorkoutBuilderState`, `ExerciseDraft`, `SectionType`,
etc.) is the single source of truth for both platforms, so the two builders can no
longer drift into incompatible `metadata.workout` shapes. Unit coverage lives in
`frontend/src/components/WorkoutBuilder/buildWorkoutPayload.test.ts`.

> **Historical note:** the mobile builder previously wrote a non-playable shape
> (numeric params, `type: 'main'`, numeric `setGroup`). Mobile-built workouts
> created before this change may still carry the old shape and not play back
> cleanly.

---

## Trainer / Client Sharing

1. Trainer creates a workout programme (List, type=`workout`)
2. Adds client as a member
3. Client follows the programme and logs sessions
4. Trainer views client's `WorkoutSession` and `ExerciseLog` history

Client session data is scoped by `user` — a trainer can query sessions for a specific client if they are an admin of the shared list.

---

## Personal Records

When a `WorkoutSession` is completed, the backend checks for new personal records (max weight, max reps, max volume) and stores them in `session.personalRecords[]`. The client surfaces these with a celebration UI.

---

## Related Documents

- [API Reference — Workout Sessions](../architecture/api-reference.md#workout-sessions)
- [Data Models — WorkoutSession](../architecture/data-models.md#workoutsession)
- [Data Models — ExerciseLog](../architecture/data-models.md#exerciselog)
- [Task & List System](task-list-system.md)
