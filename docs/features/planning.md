# Daily & Weekly Planning

## Overview

Shelf uses a two-tier planning system to help users bridge long-term task management with daily execution.

```
Tasks (lists)
    │
    ▼
Weekly Plan ──── assign tasks to days of the week
    │
    ▼
Daily Plan ("Today's plan") ──── what I'm doing today
    │
    ▼
TaskCompletion ──── record of what was done
```

---

## Weekly Plan

### Purpose
High-level intent for the week. Users drag tasks from their lists into specific days without committing to a time.

### Data Model

| Field | Notes |
|---|---|
| `weekStartDate` | **Monday**, midnight UTC — unique per user per week (weeks run Mon → Sun) |
| `intentions[]` | Per-week "do X ×N" targets, seeded from lists' `weeklyQuota` (list-linked) or free-text `label` |
| `capacity` | Lightweight per-week context (`energy`, `away`, `focus[]`, `sundayMode`, `notes`) |
| `items[].task` | Reference to a Task |
| `items[].estimatedDay` | `0`=Sun … `6`=Sat (JS day-of-week; kept stable even though the week window starts Monday) |
| `items[].status` | `planned` · `in_progress` · `completed` · `skipped` |
| `userConfirmed` | Whether user has reviewed the plan |

One `WeeklyPlan` document per user per week (compound index enforces this).

> **Week start moved from Sunday to Monday.** Weeks now run Monday → Sunday.
> `estimatedDay` retains the JS `0`=Sunday convention so day-of-week comparisons
> stay valid; only the week window and the wizard's display order changed. Old
> Sunday-keyed `WeeklyPlan` documents are left to orphan (no migration). A future
> setting may make the week's first day user-configurable (some users treat Sunday
> as a set-up day).

---

## Flexible planning philosophy

The product is a **flexible, ADHD-oriented lifestyle-planning app**, not a rigid
scheduler. The design principles that follow from this:

- **Weekly intent over fixed schedules.** The user wants to do things a certain
  number of times per week (gym ×N, jiu-jitsu ×N, piano ×N) and **decides on the
  day** which to do based on how they feel — rather than "gym every Monday". This is
  modelled by list `settings.weeklyQuota` + weekly targets and by *suggestions*, not
  by locking tasks to specific weekdays.
- **Turn-taking, not alternating rules.** Chores are shared with a partner and
  decided day-to-day, so the app suggests rather than enforces an owner.
- **The planning surface is the reminder.** Notifications nudge the user to *make a
  plan* (daily/weekly), not to nag about individual task deadlines. See
  [Rollover Review](#rollover-review) and
  [notifications](notifications.md).
- **Prompt the plan the user rarely makes.** Lists help enormously but the user
  seldom sits down to write them; daily/weekly prompts exist to get the list made.

**Strictly time-bound, pre-planned items** (a wedding, a flight to book, an
appointment) sit outside this flexible loop. They are modelled as **dated Lists**
(a List with a `deadline` — an `event` type happens *at* a moment, a `project` type
is *due by* a date), surfaced on a **calendar view**. See
[Calendar, Events & Projects plan](../future/calendar-events.md). Dated-list urgency
in the [suggestion ranking](#suggestion-ranking) already surfaces this event/project
work as the date approaches, and is the interim mechanism before the calendar ships.

### API

```
GET    /api/weekly-plan                          — this week
GET    /api/weekly-plan/by-date?date=YYYY-MM-DD  — week containing date
GET    /api/weekly-plan/day?date=YYYY-MM-DD      — items for a specific day
POST   /api/weekly-plan/items                    — add task
DELETE /api/weekly-plan/items                    — remove task (body: { taskId })
PUT    /api/weekly-plan/items/status             — update status
PUT    /api/weekly-plan/items/estimated-day      — re-assign day
PUT    /api/weekly-plan/reorder                  — reorder items
POST   /api/weekly-plan/confirm
```

See [API Reference — Weekly Plan](../architecture/api-reference.md#weekly-plan) for full payloads.

### Weekly Plan Wizard (mobile)

`mobile/src/components/weekly-plan/WeeklyPlanWizard.tsx` is a full-screen modal
(mirroring `DailyPlanWizard`) owned by `HomeScreen`. It is a **thin step controller**
(fetches the week's plan once, tracks the active step) composed of small pieces:
`WeeklyWizardStepper` (progress) and `WeeklyWizardNav` (Back/Next/Done) plus seven
steps under `weekly-plan/steps/`. **Priorities come before day-by-day scheduling** —
the day grid is the *last* step:

1. **Capacity** (`CapacityStep`) — a lightweight gut-check: energy, "away this week",
   focus chips (rest · socialise · save money · cook more · a hobby · a project),
   "use Sunday to prep, rest, or see people", and a free-text note. Autosaves via
   `useSetWeeklyCapacity`.
2. **Priorities** (`IntentionsStep` + `IntentionRow`) — the week's intents as "do X ×N":
   quota-derived targets (seeded from lists' `weeklyQuota`) with ± steppers, free
   one-off intents, and list linking (chores / a project). Autosaves via
   `useSetWeeklyIntentions`. A **free-text priority creates a real Task** (via
   `createTask`, linked through `WeeklyIntent.task`) so it's trackable and can be
   scheduled onto a day later — even if left unassigned.
3. **Schedule** (`ScheduleStep`) — the week's [recurring events](recurring-events.md)
   Mon → Sun (`WeekScheduleOverview`); tap one to **cancel or move just this week's
   occurrence** (or restore it). Below, `WeeklyEventPrep` asks "Piano lesson is Wed at
   11:00 — commit some prep this week?" and commits linked tasks to the week (no day).
4. **Coming up** (`EventsStep`) — reuses `WeeklyDeadlinesSection` to review dated
   Lists/Tasks landing in the week before committing to days.
5. **Plan ahead** (`PlanAheadStep`) — dated lists in the run-up (see
   [Lead-time run-up prompts](#lead-time-run-up-prompts)); commit loosely (Focus) or
   pick specific tasks.
6. **Days** (`DayAssignmentStep`) — pick a day (`WeekDayStrip`, **Monday-first** pills
   with per-day counts). Directly under the picker sit that day's **fixed slots**
   (`DayEventsStrip` — recurring events with their times) and the tasks **already on that day**
   (`WeeklyPlanItemRow`, with a "Move to day" sheet + remove). Below the
   **"Assign tasks to {day}"** heading is the pool you schedule from:
   `CommittedAssignList` (tasks committed for the week with no day yet — e.g. from
   Plan ahead — tap to drop onto the day via `updateWeeklyPlanItemEstimatedDay`),
   `WeeklyPriorityChips` (each priority as a counter — "Gym 1/3" — tapping schedules one
   of its tasks onto the day; progress via the pure `intentionProgress` helper), and
   `CategoryTaskPicker` for anything else. There is **no "any day" bucket** — unscheduled
   commitments live in this pool (and surface in Review and the daily planner).
7. **Review** (`ReviewStep`) — a read-only end-of-wizard overview: priority progress,
   commitments with no day yet (`estimatedDay === null`), focus lists, and per-day counts.

**Surfaces:**
- **Your week** (`WeekOverviewScreen`, stack `WeekOverview`): an overview with weekly
  targets, the week's schedule (`WeekScheduleOverview`), what's committed
  (`week-overview/WeekCommitments`) and prep prompts. **Plan your week / Edit plan**
  opens the wizard from there. It's reached from a "Plan your week" card on Today
  (shown when viewing today **and the week isn't confirmed yet**), from
  **More → Your week**, and from the weekly reminder push.
- **Web Your week** (`/week`, `frontend/src/pages/WeekOverview/`, nav **Your week**): the
  same blocks (targets, committed, schedule, prep) with a **Plan your week / Edit plan**
  button that opens the web weekly wizard. Web Today shows a "Plan your week" link to it
  while the week is unconfirmed; the wizard's **Done** confirms the week.
- The `weekly_plan_reminder` / `weekend_plan_reminder` push and in-app notifications
  (see [notifications → Deep-link routing](notifications.md#deep-link-routing-on-tap)).

**How the week feeds the day.** Assigning a task to a weekday (`estimatedDay`) surfaces
it two ways, both via `PlannedFromWeekSection` (`mobile/src/components/PlannedFromWeekSection.tsx`),
which filters the week's items to the day being viewed:
- On the Today screen for that day, a "From your weekly plan" list (web: "Pencilled in
  for today"), only until the day is planned (any items on it, or confirmed). It sits
  between the day's events and **Plan Your Day**.
- Until the day is planned, **Plan Your Day** (web: *Plan my day*) is just the button,
  with no border or text, centred between the events and the pinned lists. Once there's
  a plan that isn't confirmed, it becomes the "Your plan isn't confirmed yet" card.
- Inside `DailyPlanWizard` for that day — the same list with an **Add** action that puts
  the task on that day's daily plan (`addTaskToPlan`).

The backend also ranks weekly-plan items for the current day first in
`/daily-plan/suggestions` (`fromWeeklyPlan: true`).

**"Coming up this week"** lists in-app deadlines — `List.deadline` and `Task.deadline`
falling inside the week window — computed client-side by `getDeadlinesInWeek`
(`mobile/src/utils/week.ts`). There is no separate Event model; a dated List *is* the
event (see [Calendar, Events & Projects plan](../future/calendar-events.md)).

**Week semantics.** Weeks run **Monday → Sunday**. The weekly reminders fire at Sun
20:00 (`sunday_evening`), Mon 07:00 (`monday_morning`) and Fri 18:00 (weekend). Because
Sunday is now the *last* day of the week, the `sunday_evening` reminder opens the
**upcoming** week (next Monday); `monday_morning` and the weekend reminder open the
**current** week. The client honours `targetWeekStartDate` from the push payload and
falls back to `weekStartForReminder`; the backend computes it via
`computeTargetWeekStart` (`backend/src/utils/reminderWeek.js`).

---

## Daily Plan ("Today's plan")

### Purpose
The execution list for today. Auto-populated from weekly plan items with `estimatedDay` matching today's day of week. Users can add additional tasks manually.

Shown on Today as **"Today's plan"**. *Shelf* is the app name (the metaphor of putting tasks on your shelf in the morning and taking them off as they're done); since Dec 2026 the UI no longer uses "shelf" as a feature name, because new users needed it explained. Code identifiers (`ShelfSection`, `AddToShelfSheet`) keep the old name. New users with only their signup lists and nothing planned see a **welcome hero** (`WelcomeHero`, `isFirstRun`) instead of the empty plan.

### Data Model

| Field | Notes |
|---|---|
| `date` | Midnight UTC — unique per user per day |
| `items[].task` | Task reference |
| `items[].order` | Sort order within the shelf |
| `items[].status` | `planned` · `in_progress` · `completed` · `skipped` |
| `items[].startedAt` | When user began working on it |
| `items[].completedAt` | When user finished |
| `userConfirmed` | User has reviewed and confirmed the day |

### Quick add

"Quick add" (the daily/weekly wizards, the web Today/PlanDay forms) creates a real
but minimal `Task` — title only — and adds it to the plan's `items`. Useful for
ad-hoc things like "Call dentist" that you jot down and either tick off as a
reminder or open later to flesh out. There is no separate quick-item record; a
quick add is just a Task with no detail yet.

### API

```
GET    /api/daily-plan                       — today
GET    /api/daily-plan/:date                 — specific date (YYYY-MM-DD)
POST   /api/daily-plan/auto-populate         — pull in scheduled tasks
POST   /api/daily-plan/items                 — add task (body: { taskId, date? })
DELETE /api/daily-plan/items/:taskId         — remove task
PUT    /api/daily-plan/items/:taskId         — update item status
PUT    /api/daily-plan/reorder
POST   /api/daily-plan/add-list              — append all incomplete tasks from a list
POST   /api/daily-plan/confirm
POST   /api/daily-plan/tasks/:taskId/push    — push deadline to tomorrow / next_week
POST   /api/daily-plan/tasks/:taskId/close   — archive task
GET    /api/daily-plan/suggestions
GET    /api/daily-plan/search?query=
GET    /api/daily-plan/rollover              — yesterday's leftovers
POST   /api/daily-plan/rollover/:taskId      — action a rollover item
```

See [API Reference — Daily Plan](../architecture/api-reference.md#daily-plan) for full payloads.

### Daily plan confirmation ritual

When viewing today on Home, a banner asks **"Ready to commit to today?"** with a single **Confirm today's plan** button. Tapping it calls `POST /api/daily-plan/confirm`, flipping `DailyPlan.userConfirmed` to `true`. The banner then collapses to a quiet **"Today's plan confirmed"** pill.

This is the morning ritual surface: open Home → action rollover items → glance at weekly targets and Today's plan → tap **Confirm**. The act of confirming is a mental commitment marker, not a state-transition gate — the rest of the app behaves identically before and after.

Component: `mobile/src/components/PlanConfirmationBanner.tsx`, mounted in `HomeScreen` between the rollover and weekly-targets sections, only when `isToday()`.

A new `DailyPlan` document defaults to `userConfirmed: false`, so each morning the banner reappears.

### Weekly targets (quota progress)

Lists that carry `settings.weeklyQuota > 0` appear under **Weekly targets** on the **Your week** overview, showing each list's progress this week. They aren't shown on Home, which keeps only today's plan and pinned lists. See [Task & List System → Weekly quota](task-list-system.md#weekly-quota-default-week-targets) for the underlying model.

The mobile component (`mobile/src/components/week-overview/WeeklyTargets.tsx`) reads from [`GET /lists/quota-status`](../architecture/api-reference.md#lists). The status query is invalidated by both `List` mutations (creating / editing a quota) and `Completion` mutations (logging a task as done updates the bar).

### Suggestion ranking

`GET /api/daily-plan/suggestions` orders tasks the user might add to today. Ranking
logic lives in the pure, unit-tested `backend/src/utils/suggestionRanking.js`
(`suggestionTier` / `compareSuggestions`):

1. **Weekly-plan items** scheduled for today (signal: user has already committed this to a day)
2. **Dated urgency** — tasks belonging to a list whose `deadline` is within 14 days, **or** tasks linked to a [recurring event](recurring-events.md) with an occurrence in the next 7 days (`eventPrep`, e.g. practice before Wednesday's lesson), soonest first. This is how the app surfaces event work (wedding, holiday, project milestone, lesson prep) as the date approaches. Recurring-event tasks themselves are excluded from suggestions — they are scheduled, not picked.
3. **Weekly intent still short** — tasks on a list with an active "do X ×N" intent (`WeeklyPlan.intentions`) that hasn't hit its count this week; most-behind intent first. This is how intents *drive suggestions* rather than locking tasks to weekdays.
4. **Never completed** — tasks with no completion history
5. **Most overdue** — by `daysSinceCompletion` descending

Each item carries:
- `daysUntilDeadline` (null when the source list has no deadline or it's >14 days out) — the UI renders a "due in N days" indicator.
- `intent` (`WeeklyIntentStatus` or null) — `{ targetCount, completedThisWeek, remaining }` when the task's list has an active weekly intent; the UI shows "N left this week".
- `suggestedOwner` (`{ _id, name }` or null) — **turn-taking**: for a shared *chore*, the member who has gone longest without doing it. A *suggestion* ("your turn: Name"), never enforced alternation. Scoped by `isTurnTakingCandidate` to chore-type tasks — household-chore-template tasks or any recurring task — so one-off shared tasks (a shared project item, a shopping entry) don't get a "whose turn" hint.

**Platform parity.** `intent` + `suggestedOwner` enrichment lives in the shared
`utils/suggestionEnrichment.js` and is applied to **both** suggestion surfaces — the
plan-day wizards' task suggestions (`/daily-plan/suggestions`) and their chore
suggestions (`/tasks/chore-suggestion`). The two endpoints are slated to merge; see
[suggestion-endpoint-consolidation](../future/suggestion-endpoint-consolidation.md).
Web may grow a richer visual planning UI later, but both platforms keep feature
parity for now, with **mobile as the primary surface**.

### Lead-time run-up prompts

`GET /api/daily-plan/run-up` returns dated Lists whose `deadline` falls in a
planning lead window (1–56 days out) so the client can nudge the user to plan the
run-up (book flights, buy a gift) *before* deadline-urgency ranking surfaces the
tasks. Consistent with "the planning surface is the reminder" — a prompt to plan,
not a per-task nag. Each `RunUpPrompt` carries `{ list, daysUntil, weeksUntil,
taskCount, incompleteCount, hasRunUpTasks }`; `hasRunUpTasks: false` (no run-up
tasks captured yet) is the strongest nudge. Logic is the pure
`computeRunUpPrompts` in `suggestionRanking.js`.

Surfaced as the **"Plan ahead"** step in the weekly plan wizard
(`components/weekly-plan/steps/PlanAheadStep.tsx`), not on Home. For each dated
list the user can commit two ways:

- **Focus this week** — a loose whole-list commitment stored as `focusLists` on
  the weekly plan (`POST/DELETE /api/weekly-plan/focus-lists`). The daily planner
  then prompts the user to pick a task from that list day by day.
- **Pick tasks** — a specific commitment: chosen tasks are added as weekly-plan
  `items` (with `estimatedDay: null` = "any day" until pencilled onto a day in
  the Days step). Day-assigned commitments surface on their day; any-day
  commitments surface under "Committed this week" in the daily planner.

---


### Removing items without completing them

Long-press a card in Today's plan (mobile) to open an action sheet:

- **Push to tomorrow** — adds the task to the next day's plan (`POST /daily-plan/items` with `date`), then removes it from the current day. Add-first ordering means a failure never loses the item. Date maths lives in `mobile/src/utils/planDate.ts`.
- **Clear from today** — drops it from the plan only (`DELETE /daily-plan/items/:taskId`). The task itself, its deadline and completion history are untouched.

Logic: `mobile/src/hooks/useShelfItemActions.ts`; UI: `ShelfItemActionSheet`.

### Pinned lists: clear completed

Each pinned list on Home shows **Clear completed (n)** when it has done items. After confirmation it archives (soft-deletes, `PATCH /tasks/:id/archive`) every completed task so completion history is preserved. Only a task's owner can archive it; items owned by others are skipped with an error notice. `GET /home` excludes archived tasks from pinned lists. Logic: `mobile/src/hooks/useClearCompletedTasks.ts`.

## Rollover Review

Surfaces at the top of HomeScreen as **"Left over from yesterday"** whenever the user is viewing today's plan. Renders a short list of tasks that the user should consciously decide about before planning the rest of the day.

### What appears

Any task satisfying at least one of:
1. **Yesterday's plan** — was on yesterday's `DailyPlan` with status not in `{completed, skipped}`
2. **Missed recurring** — has a `schedule` matching yesterday and no `TaskCompletion` logged for yesterday
3. **Past deadline** — `deadline` timestamp is before today (midnight UTC) and `state ≠ done`

…and **excluded** if the task is already on today's, tomorrow's, this-week's, or next-week's plan, or has a `TaskCompletion` dated today.

### Actions

Each row offers four chips:
- **Done** — logs a completion dated yesterday end-of-day; non-recurring tasks are marked `state: 'done'`
- **Today** — appends to today's daily plan
- **Tomorrow** — appends to tomorrow's daily plan; if `deadline` is in the past, pushes it forward to tomorrow
- **Next week** — appends to next week's weekly plan (week starts Monday); past deadlines pushed forward 7 days

When yesterday's plan contained an item for the task, that item is marked `completed` (Done) or `skipped` (other actions) so the task doesn't re-appear on subsequent loads. The design intent: **the planning surface is the reminder** — push notifications only prompt plan-making; nothing nags about individual task deadlines.

### Components
- Mobile: `mobile/src/components/RolloverSection.tsx`, mounted in `HomeScreen` gated on the date being today.
- Backend: `rolloverController.getRollover` + `rolloverActionController.rolloverAction` (`backend/src/controllers/`).

### Manual smoke test

Each path triggers a different source. Easiest verification flow:

1. **Yesterday's plan path** — yesterday, plan a task into your day; don't complete it. Today, open Home → it appears in "Left over from yesterday". Tap **Today**; the task moves into Your Shelf and disappears from rollover.
2. **Missed recurring** — give a task `schedule.type = 'daily'` (or weekly matching yesterday's day-of-week), confirm no `TaskCompletion` exists for yesterday. It should appear in rollover.
3. **Past deadline** — create a task with a `deadline` set to yesterday and leave `state: 'todo'`. It should appear. Tap **Tomorrow**; verify the task's `deadline` field is now tomorrow's epoch. Repeat with a *future* deadline (e.g. next Friday) — tapping Tomorrow should still move the plan placement, but the deadline string should remain the future date.
4. **Idempotency** — after any action, pull-to-refresh: rollover should not re-include the actioned task.

---

## Daily Plan Wizard

The wizard guides a user through building their shelf for the day. It runs as a modal or screen at the start of the day.

**Steps:**
1. **Due today** — shows tasks with `deadline = today` or `estimatedDay = today` from weekly plan
2. **Add tasks** — browse lists and add tasks to the day
3. **Confirm** — review order, mark plan confirmed

**Recurring events.** Both wizards open with the day's **schedule**: time-slotted
[recurring events](recurring-events.md) with their times (`DayScheduleSection` / web
`DaySchedule`). After it come **prep prompts** for events in the next 7 days that
have linked tasks ("Piano lesson Wed 11:00 — nothing logged since last time. Time to
prep?"), each with a one-tap add. On Today, the day's events are rows at the top of **Today's plan**
(mobile `DayScheduleList`, web `DaySchedule title={null}`). Prep prompts are in the
daily wizard and on Your week, not on Today.

**Chores.** The daily wizard offers a "Got a few minutes?" chore by time slot (5 / 10
/ 15 min) plus the overdue long chore, and tapping one adds it to the day
(mobile `daily-plan/ChoreSuggestionsSection`, web `PlanDayWizard/ChoreSuggestions`;
labels from the shared `utils/planning.ts`).

**Training.** If the user has a programme, the daily wizard and the weekly wizard's
Days step show a "Your training · Next: Session C [Add]" card for the next session
not yet planned; the weekly Priorities step offers "Train N× this week". See
[Trainer portal](trainer-portal.md).

**Components:**
- Web: `frontend/src/components/PlanDayWizard/`
- Mobile: `mobile/src/components/DailyPlanWizard.tsx` — a thin controller composing
  `components/daily-plan/*` (rollover review, quick add, header/footer) and
  `components/events/*` (schedule + prep).

The **web weekly wizard** (`frontend/src/components/WeeklyPlanWizard/`) is a single
screen; it shows "This week's schedule" (cancel / move / restore each occurrence,
commit prep) above the day picker, and each day's fixed slots under it.

---

## Task Scheduling

Tasks can carry a `schedule` object for more complex recurrence patterns:

```typescript
schedule: {
  type: 'weekly',
  daysOfWeek: [1, 3, 5],   // Mon, Wed, Fri
  startDate: '2026-01-01',
  endDate: '2026-06-30',
}
```

The `recurrence` field is the simpler alternative for common intervals (`daily`, `weekly`, etc.).

Scheduled tasks surface in the weekly and daily planner on their scheduled days.

---

## Home Screen

The **+** button on Today (`components/home/HomeFabMenu`) dims the screen and fans
three round options out of the button along a quarter circle (rendered in the screen, not a Modal, so the + never moves; titles sit on contrasting pills) (`FabBubble`, geometry
in the tested `fabBubbleLayout`). The + turns into a × to close.

| Option | Opens |
|---|---|
| **Select task** | Pick a task you already have for today |
| **Task or note** | The **Quick add** sheet (`openCapture` on the app-wide note form, see [notes](notes.md#entry-points)): a **Task \| Note** toggle that starts on whichever was used last. Task = a title, an optional **Focus** time ("Focus - 25 min") a list (To Do by default, picked under category headings) and **Add to today’s plan** (ticked by default; the day Home is showing), **Save**, or **More** → the full task form's second page with all of that carried over |
| **List or event** | The list wizard: type (Event first), name, description, then that type's wizard. Event → the event form; see [creating a list](task-list-system.md#creating-a-list-mobile) |

Home only makes new top-level things. Adding inside something (a list in an event, an
item or note on a list) is the "+" on that list or event. Three options keep the labels
clear of each other at the 150 radius; five (separate task, note, list, event) crowded it.

`GET /api/home` returns an aggregated payload for the home screen including:
- Today's `DailyPlan` summary (incomplete count, next item)
- This week's `WeeklyPlan` summary
- Pinned lists
- Tasks with approaching deadlines

---

## Related Documents

- [Data Models — DailyPlan](../architecture/data-models.md#dailyplan)
- [Data Models — WeeklyPlan](../architecture/data-models.md#weeklyplan)
- [API Reference — Daily Plan](../architecture/api-reference.md#daily-plan)
- [API Reference — Weekly Plan](../architecture/api-reference.md#weekly-plan)
- [Task & List System](task-list-system.md)
