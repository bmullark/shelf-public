# Simple Today + list model cleanup

> Status: **Phase A and Phase B delivered** on mobile and web (`feat/simple-today`,
> Dec 2026). The learning→hobby migration and the personal-data restructure are
> still to run. Comes out of setting up a real account end to end
> (trips, wedding, hobbies, projects). Model background:
> [Task & List System](../features/task-list-system.md).

## Why

Opening the app should feel like opening a notepad: today's list, nothing else
competing for attention, and adding a line is one tap (the **+** menu). Planning
the week, targets and suggestions are there when you want them, not on top of the
day.

Setting up real data also showed three gaps in the list model: an item can't open
another list, `filedListId` duplicates `list`, and events have no end.

---

## Phase A — Today is a notepad (mobile, then web)

### Home, top to bottom

1. **Plan-your-week prompt**: only while the week is unplanned (`PlanYourWeekCard`).
2. **Today's plan**: the day's list (`ShelfSection`). The day's scheduled events
   (`DayScheduleSection`) become rows in the same list, sorted by time, keeping
   their current card design with the time badge. Tasks committed to today from
   the week plan (`PlannedFromWeekSection`) are plain rows too.

3. **Pinned lists**: quick access to a list you need on the spot ("I'm in the
   shop, what do we need?"). Any list can be pinned.

Nothing else. Moved off Home:

| Section | Moves to |
|---|---|
| `WeeklyTargetsSection` | **Your week** overview (below) |
| `TrainingCard` | Hidden by default; see "Training on Today" |
| `EventPrepSection` | The plan-your-day wizard (it already shows prep prompts) and Your week |
| `ChoreSuggestionsSection` | The plan-your-day wizard |

`CoachInviteBanner` and `WelcomeHero` stay because they're one-off and dismissible.

**Web** (`frontend/src/pages/Home/`): the daily/weekly toggle is gone. Home is
`PlanYourWeekPrompt` → `TodayPlan` (events via `DaySchedule title={null}`, plan rows,
`PlanPrompt`, `PlannedFromWeek`) → `PinnedLists`. Web had no weekly targets or training
card on Home, so nothing moved there. The old `WeeklyPlanView` is deleted; Your week
replaces it.

### Your week

- New `WeekOverviewScreen`, built from existing sections:
  - weekly targets with progress
  - this week's schedule (`WeekScheduleOverview`)
  - what's committed to the week
- An **Edit plan** button opens `WeeklyPlanWizard`.
- The Home prompt and the More menu item open it. The More label "Plan your week"
  becomes **Your week**.

### Training on Today

The card shows only when there's a reason to:

- **A programme the client hasn't started.** The coach assigned it and there's no
  completed or in-progress session from it (`shouldShowTrainingCard`). Delivered.
  Having trained from a programme stands in for having acknowledged it, so no new
  field is needed. A separate "seen" flag can come later if a client opening a
  programme without training should also hide the card.
- **An active coach nudge.** Planned; see [trainer-workout-nudge](trainer-workout-nudge.md).

The **Start session** button is removed. The card opens the programme, and
starting stays on the planned item and the programme screen.

### Editing one event vs the series

- Opening **Edit** from an occurrence passes that occurrence's date
  (`EventForm { eventId, occurrenceDate }`).
- Saving a time or date change then asks **This event / All events**:
  - **This event** writes an `eventSchedule.exceptions` entry with status `moved`
    (the existing per-occurrence move).
  - **All events** updates the series, as today.
- Opened from the list or the event detail with no occurrence, the form edits the
  series.

---

## Phase B — List model

All four steps are delivered. The learning migration script is written but not yet run against prod.

1. **Sub-lists.** Add `Task.subList`: the list this item opens. Then:
   - access checks: reading or writing `subList` requires access to the target list
   - shared type and RTK hooks
   - the row shows the child list's progress (3/7); tapping it opens the child
   - mobile and web
2. **Remove `filedListId`.** No stored task uses it. Remove it from the model, the
   route validators, the shared type and the task form, and fix the `Task.list`
   schema comment.
3. **Hobby targets roll up.** `GET /lists/quota-status` counts completions on a
   hobby's own tasks plus the lists its items open. Fold `learning` into `hobby`
   (migration, plus the practice CTA on hobby lists).
4. **Event start + end.** Add `List.endsAt` (optional). The create and edit form
   gets an end date/time, and the calendar renders an event across every day it
   spans.

Each step follows the CLAUDE.md endpoint checklist and ships with tests and docs.

## Verification

- Open the app: the plan-your-week prompt (if unplanned) sits above today's plan.
  Today's plan holds today's tasks and today's timed events, in time order.
- Your week shows targets. Edit plan opens the wizard.
- A finished workout yesterday shows no training card today. A newly assigned,
  unopened programme does show the card.
- Editing a Wednesday piano lesson to 12:00 with **This event** moves only that
  Wednesday.
- The wedding's "Wedding website" row shows 0/7 and opens the project.
- Music ×2 ticks when a task in any music project is completed.
- Paris weekend spans Sat–Mon on the calendar.
