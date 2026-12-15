# Calendar, Events & Projects — Implementation Plan

> Status: **Phases 1 & 2 largely delivered** — calendar-ready Lists + calendar view
> (web + mobile), and the flexible planning loop (intentions drive suggestion
> ranking, turn-taking hints, lead-time run-up prompts). Remaining: lead-time /
> plan-making **reminders**. **Phase 3** (external Google/ICS sync) is deferred as a
> low-priority nice-to-have (decisions captured at the end).
> Companion to the shifted product thesis in
> [planning → Flexible planning philosophy](../features/planning.md#flexible-planning-philosophy).

## Product thesis

The app is a **flexible, ADHD-oriented lifestyle-planning tool**. Most work is
*flexible* — the user wants to do things a certain number of times per week and
decides on the day which to do (the existing weekly-intent / daily-plan loop). But
some things are **strictly time-bound and planned ahead** (an appointment, a
wedding, a holiday, booking flights). Those need a **calendar**, lead-time prompts
so they aren't forgotten, and eventually **sync with external calendars**.

## Core modeling decision — no separate Event entity

Events and Projects are the **same shape** as an existing concept: a **dated List**.
`List.deadline` already exists and its schema comment literally reads *"Optional
date the list is working toward (e.g. event date, project deadline)."* A dated List
already carries tasks, sharing (`members` / `group`), shopping items, and quota — so
the "run-up to-do" (bookings, accommodation, a shared shopping list) is just the
List's tasks. We build on this rather than duplicating it.

A dated context differs only in **what its date means**:

| Concept | `List.type` | What the date means | On the calendar |
|---|---|---|---|
| **Event** | `event` (new) | **Happens at** a moment (with time-of-day, or all-day) | Rendered at its start |
| **Project** | `project` (exists) | **Due by** a deadline | Rendered at its due date |
| Any dated list | (any type) | Working-toward date | Optional marker |

**The Calendar is a *view*, not a new store.** It queries **dated Lists** (events
by start time, projects/deadlines by due date) and **dated Tasks**
(`deadline` / `startTime` / `schedule`) in a date window and renders them. There is
no `Event` collection.

The only genuinely new data is on List: an `event` type value and an `allDay` flag
(the existing `deadline: Date` already holds a time-of-day for timed events).

---

## Phase 1 — Make Lists calendar-ready + a calendar view

Follow the CLAUDE.md new-endpoint checklist (model → shared type → controller →
route → RTK hook → `api-reference.md` / `data-models.md`).

**Backend** ✅ delivered
- `backend/src/models/List.js`: `'event'` added to the `type` enum; `allDay:
  Boolean` (default `false`) added. `deadline: Date` reused as the event datetime /
  project due date. A `deadline` index supports range queries.
- Calendar range endpoint: `GET /api/calendar?from=&to=`
  (`controllers/calendarController.js`, `routes/calendar.js`) — a thin read that
  composes existing List/Task queries. Task `deadline`/`startTime` are epoch
  strings, so the window filter runs in JS via `utils/calendarWindow.js` (unit
  tested).

**Shared (`packages/shared`)** ✅ delivered
- `ListType` extended with `'event'`; `allDay?: boolean` added to `List`;
  `CalendarRange` / `CalendarResponse` types added.
- `useGetCalendarQuery({ from, to })` added in `api.ts` (Calendar RTK tag).
- Platform-agnostic date math in `utils/calendar.ts` (`getMonthGrid`,
  `monthGridRange`, `dayKey`/`dayKeyForValue`, `bucketByDay`) — bucketing uses
  **local** day keys; unit tested (mobile jest, which transforms shared TS).

**UI (web + mobile) — small, composable components (CLAUDE.md ~300-line cap)** ✅ delivered
- Built bottom-up: `EventChip` → `DayCell` → `MonthGrid` → `CalendarView`
  (`frontend/src/components/Calendar/*`, `mobile/src/components/calendar/*`).
- Tap a day → the event form, one-off, on that day (it replaced
  `CreateDatedListModal`; a project with a due date is made from the list form);
  `EventChip` → List detail (its run-up tasks) or Task detail. Past events stay on
  the calendar after they're archived. Themed via `@indy-kitty/theme` / CSS vars.
- Entry points: web `/calendar` route + nav link; mobile **Calendar** tab. (A month grid ships first; `WeekGrid` /
  day-agenda are a later refinement.)

**Reminders** ⏳ not yet built
- Lead-time reminders on dated Lists should reuse the Expo push scaffold
  (`backend/src/scripts/sendScheduledNotifications.js`); store reminder times as
  absolute UTC (avoid the server-timezone pitfall in
  [daily-reminders-setup](../guides/daily-reminders-setup.md)). This needs its own
  slice: per-list reminder-lead config (schema + shared type + API + a small UI),
  send-once dedup tracking, and a `notificationService` sender — deferred to a
  follow-up so it lands complete rather than half-wired.

**Verification:** create an Event list (dated, with time) and a Project list (due
date); both appear on the correct calendar day; adding tasks to either shows them as
the run-up. (Reminder firing pending the reminders slice above.)

---

## Phase 2 — Flexible weekly-intent planning

> **Largely delivered.** The weekly wizard's **Priorities** step captures per-week
> **intentions** ("do X ×N", seeded from lists' `weeklyQuota` plus free one-off
> intents) and a lightweight **capacity** capture on `WeeklyPlan`. Intentions now
> **drive suggestion ranking**, turn-taking hints and lead-time run-up prompts
> ship. See [planning → Suggestion ranking](../features/planning.md#suggestion-ranking).

Strengthen the "decide on the day" loop so it complements the calendar.

- **Weekly intents:** ✅ "do X ×N per week" (gym, jiu-jitsu, piano). A list with an
  active intent still short of its count this week gets its tasks boosted in
  `GET /daily-plan/suggestions` (tier 3, most-behind first) — **suggestions**, never
  fixed weekday entries. Response carries `intent` (`WeeklyIntentStatus`).
- **Turn-taking chores:** ✅ each suggestion on a shared list carries
  `suggestedOwner` — the member who has gone longest without doing the chore. A
  suggestion ("your turn: Name"), never enforced alternation. Logic:
  `suggestionRanking.pickTurnOwner`.
- **Lead-time planning prompts:** ✅ `GET /daily-plan/run-up` returns dated Lists
  1–56 days out so the client nudges the user to plan the run-up (book flights, buy
  gift) before deadline urgency surfaces the tasks. Surfaced as the **"Plan ahead"**
  section on mobile Home. Logic: `suggestionRanking.computeRunUpPrompts`.
- **Plan-making prompts:** ⏳ notifications that nudge the user to *make* the plan
  (consistent with "the planning surface is the reminder"; no per-task deadline
  nags) reuse the existing daily/weekly reminder scaffold — remaining, tracked with
  the Phase 1 reminders slice.

Cross-link [task-reminders](task-reminders.md) (opt-in execution-time reminders on
daily-plan items) as the complementary per-item reminder; keep the two distinct.

**Verification:** an intent with quota N surfaces suggestions until N completions
that week; a shared chore shows a suggested owner; a future dated List surfaces a
run-up prompt at its lead time.

---

## Phase 3 — External calendar sync (deferred · low-priority "nice to have")

> **Not scheduled.** Google/ICS sync is parked as a future nice-to-have. The
> in-app calendar (Phase 1) plus the planning loop (Phase 2) cover the core need;
> external sync is additive and carries meaningful design/OAuth/security cost.
> Captured here so it can be picked up later without re-deriving the shape.

Sketch: sync **dated Lists of type `event`** ↔ an external calendar, storing an
`externalId` (+ `provider`) on List for idempotent round-trips. **Google Calendar
first** (OAuth), then **ICS / CalDAV** import-export.

### Decisions to settle before building

1. **Sync direction.** Import-only first (external → app, read-only, lowest risk),
   or two-way from the start? Two-way needs conflict handling; import-only defers it.
2. **Conflict rule.** If two-way: last-write-wins by `updatedAt`, or per-field
   merge (e.g. app owns tasks/run-up, external owns time/location)? Needs a
   `lastSyncedAt` + per-provider revision token on List.
3. **Entity mapping.** Which external events become Lists vs standalone dated
   Tasks? Likely: only events the user opts to "track" become `event` Lists (so we
   don't mirror an entire noisy work calendar); everything else stays read-only
   overlay on the calendar view (no local write).
4. **All-day & recurring events.** Map external all-day → `List.allDay`. Recurring
   series now have an in-app home: [recurring events](../features/recurring-events.md)
   (a Task with `eventSchedule`, expanded on read, with per-occurrence exceptions) —
   a tracked external series could map onto one; untracked ones stay a read-only
   overlay.
5. **Deletes.** External event deleted → soft-unlink locally (drop `externalId`,
   keep the List + its run-up) vs archive the List. Default: unlink, keep local data.
6. **Auth & scope.** OAuth token storage (per-user, encrypted at rest), minimum
   scopes (read-only vs read/write), token refresh, and revoke handling. This is the
   main security surface and the reason it's deferred.
7. **Sync trigger & cadence.** Webhook/push channel vs periodic pull on the
   existing cron; how far forward/back to sync (reuse the calendar window?).
8. **Multi-account / multi-calendar.** One calendar per provider first; defer
   multiple source calendars and colour/category mapping.

**Verification (when built):** round-trip — create an Event list locally → appears
in the external calendar; edit externally → reflected locally; delete handled per
the policy chosen in (5).

---

## Recurring events (delivered separately)

Repeating time slots (a weekly lesson, a fortnightly appointment) are modelled as
**Tasks with `eventSchedule`** on a hobby / project List, with other tasks linked via
`linkedEvent` — see [Recurring Events](../features/recurring-events.md). Their
occurrences appear on this calendar (`GET /calendar` → `occurrences`) and in the
daily / weekly plans. Push reminders for them: [Event Reminders](event-reminders.md).

## Deferred / future considerations
- **Multi-list events.** A single occasion (e.g. a friends' trip) may want several
  lists (a shared shopping list + a personal booking checklist). v1 keeps one dated
  List per context (a second shared list can share the same date). Aggregating
  several Lists under one dated context ties into the planned **List → Group**
  scoping — revisit then, without collapsing Group (people) into a content concept.
- **Standalone dated tasks** (a lone appointment with no list) already render on the
  calendar via `Task.deadline` / `startTime`; a "quick event" can create a minimal
  dated List or a dated task — decide during Phase 1 UI.

## Related documents
- [Daily & Weekly Planning](../features/planning.md)
- [Task & List System](../features/task-list-system.md)
- [Push Notifications](../features/notifications.md) · [Task Reminders](task-reminders.md)
- [Data Models](../architecture/data-models.md) · [API Reference](../architecture/api-reference.md)
