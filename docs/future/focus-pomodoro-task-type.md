# Focus Task Type — Pomodoro Timer

> Status: **v1 implemented** (a **Focus** chip with a chosen time + the timer on the task's page; see "Implemented v1" below). Player/cycles/logging remain planned. Arose from the
> mobile UX feedback pass that removed "Focus" as a *list-type* bucket. The concept
> is not being dropped — it is being **relocated from a list category to a task
> type**.

## Why this exists

The old mobile task picker (`CategoryTaskPicker`) had four hardcoded buckets —
`household | workout | focus | hobby` — where "Focus" collected `learning` +
`project` lists. That taxonomy is being replaced by a direct `ListType` mapping (see
the list-type taxonomy work / `mobile/src/utils/listCategories.ts`), so "Focus"
disappears as a **list** category. Its tasks now live under their real Learning /
Projects / Hobby lists.

But "Focus" is still a meaningful **execution mode**: some tasks are deep-work
sessions the user wants to time-box. Examples: *"Do homework"*, *"Practice piano"*,
*"Study for exam"*. These deserve a **Pomodoro timer built into the task's detail /
active view** — directly analogous to how a **workout task** opens a **session
player** (`SupersetPlayer` / `ActiveWorkoutScreen`) instead of a plain detail modal.

## Core modelling decision — Focus is a `TaskType`, not a `ListType`

`TaskType` already exists (`packages/shared/src/types.ts`) and already drives
specialised UI via `itemType` — that's how a workout task is detected and routed to
the player today (see `TaskDetailModal` `isWorkout` check and `onStartWorkout`). A
**Focus** task type slots into the same mechanism:

- A task with a Focus type (`itemType: 'focus'` or equivalent) renders a **"Start
  focus session"** affordance in its detail view, mirroring **"Start Workout"**.
- Starting it opens a **Pomodoro player**: work interval → break → repeat, with
  configurable interval length, cycle count, and a running/paused state.
- Completion of the session can tie back into `TaskCompletion` (session count /
  focused-minutes as `executionData`, mirroring per-set workout logging).

## Sketch of the work (when picked up)

1. **Shared type** — add the Focus task type / `itemType` value in
   `packages/shared/src/types.ts`. Seed it via the item-template seed script if task
   types are seeded.
2. **Player component** — a `FocusSessionPlayer` (small, composable) modelled on the
   workout player's structure: timer display, start/pause/skip, cycle progress.
   Reuse the existing `RestTimer` primitives where sensible.
3. **Routing** — extend the workout-style branch in the task detail surface so a
   Focus-typed task offers "Start focus session" and launches the player.
4. **Logging (optional, later)** — persist completed pomodoros / focused minutes to
   `TaskCompletion.executionData` so streaks/stats are possible.

## Related

- [Task & List System](../features/task-list-system.md) — task types, list types.
- [Workout Tracking](../features/workout.md) — the session-player pattern this mirrors.
- List-type taxonomy extension (the change that prompted this) — adds `household` +
  `hobby` list types and removes the synthetic Focus/Hobby buckets.

## Implemented v1

- **Type:** a built-in `Type` with `itemType: 'focus'` (name "Focus"). `GET /types` ensures it exists once per server process (`ensureFocusType` in `typeController.js`), so no client create call is needed.
- **Creation:** a **Focus** chip with a stopwatch (`task-form/FocusChip`) on the task form's first page (`FocusTypeChip`) and in Home's Quick add (Task). Tapping it offers times (`FOCUS_TIME_OPTIONS`: 10–90 min); once picked it is highlighted and reads **Focus - 25 min**. The task gets the Focus type and the time in `metadata.targetMinutes`. Mobile only (web has no Focus type yet).
- **Timer:** a Focus task's page (`TaskDetailScreen` → `task-detail/TaskFocusTimer`) shows `FocusTimerPanel`, starting on the task's own time (20 minutes if it has none), ±5 min steppers (5–120), start/pause/reset, haptic on completion. Countdown is anchored to a wall-clock end time (`useFocusTimer`). Leaving the page discards the session.
- **Not yet:** break/cycle logic, background notification when the app is closed, logging focused minutes to `TaskCompletion.executionData`.
