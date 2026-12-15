# Data Models

All TypeScript type definitions that mirror these models live in [`packages/shared/src/types.ts`](../../packages/shared/src/types.ts) and [`packages/shared/src/types-workout.ts`](../../packages/shared/src/types-workout.ts). The shared types are the **authoritative contract** — keep them in sync with any Mongoose schema change.

---

## User

**File:** `backend/src/models/User.js`

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required |
| `email` | String | Unique, required |
| `password` | String | Hashed (bcrypt) |
| `phone` | String | Optional |
| `verified_email` | Boolean | Default: false |
| `verified_phone` | Boolean | Default: false |
| `image_url` | String | Avatar |
| `role` | String enum | `member` (default) · `coach`: a personal trainer using the [trainer portal](../features/trainer-portal.md). Set by coach signup or an admin. Gates the web coaching nav. |
| `subscription` | Object | Coach plan payment: `status` (`none · trialing · active · past_due · cancelled`), plus `provider`, `externalCustomerId`, `currentPeriodEnd` reserved for Stripe. Admin-set; not enforced yet. |
| `isAdmin` | Boolean | Back-office staff. Set only by `scripts/setAdmin.js`. See [admin-panel.md](../features/admin-panel.md). |
| `isPersona` | Boolean | Seeded demo account. Set only by `scripts/seedPersonas.js`; the only accounts an admin can impersonate ([personas.md](../development/personas.md#impersonation)). |
| `disabledAt` | Date \| null | Set by an admin; blocks sign-in and all authenticated requests. |
| `onboarding` | Object | Welcome wizard: `pending` (true only for accounts created since the wizard shipped), `completedAt`, `useCases[]` (`training · household · shopping · tasks`). See [onboarding](../features/onboarding.md). |
| `groups` | [ObjectId → Group] | Deprecated |
| `lists` | [ObjectId → List] | User's lists |
| `contacts` | [ObjectId → User] | Addressbook |
| `pinnedLists` | [ObjectId → List] | Shown on home |
| `defaultShoppingList` | ObjectId → List | Quick-add target |
| `preferences` | Object | `weightUnit`, `theme`, `language` |
| `refreshTokens` | [String] | Active refresh tokens, one per device session (max 10). `select: false` — never returned by API. |

---

## List

**File:** `backend/src/models/List.js`

The central organisational unit. Replaces the deprecated `Group` model.

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required |
| `description` | String | Optional note (≤ 1000 chars) shown under the header on the list's page. Default `''`. |
| `type` | String enum | `standard` · `shopping` · `workout` · `project` · `event` · `household` · `hobby` · `guests` (+ legacy `learning`, folded into `hobby`). `guests` = an event's [guest list](../features/guest-lists.md) |
| `color` | Number | Index into `listColors.js` palette |
| `owner` | ObjectId → User | Required |
| `members` | [ObjectId → User] | Read + complete access |
| `admins` | [ObjectId → User] | Full management access |
| `settings.allowMemberAdd` | Boolean | |
| `settings.autoResetOnComplete` | Boolean | |
| `settings.trackHistory` | Boolean | |
| `settings.defaultRecurrence` | String enum | `none` · `daily` · `weekly` · `monthly` |
| `settings.completionBehavior` | String enum | `remove_daily` · `keep_visible` · `reset` |
| `settings.workout.kind` | String enum | `programme` · `session` — explicit multi-session programme vs standalone session container. (Was missing from the schema before the trainer portal, so earlier values were silently dropped.) |
| `items` | [ListItem] | Ordered task references |
| `isDefault` | Boolean | System-created list |
| `deadline` | Date \| null | The date the list works toward. For `type: 'event'` it is the moment the event *happens at*; for `type: 'project'` it is the *due by* deadline. Powers the calendar view and boosts the list's tasks in plan suggestions as the date nears. |
| `endsAt` | Date | Optional end of an `event` list (a trip Sat–Mon, a party 19:00–23:00). Must not be before `deadline`; the calendar shows the event on every day it spans. Default `null`. |
| `allDay` | Boolean | `true` = `deadline` is a date (an all-day event, or due on the day), `false` = it carries a time of day. Lists saved before deadlines had times sit at local midnight with `false`, and read as due on the day. Default `false`. |
| `attendance` | [{ user, status, respondedAt }] | For `type: 'event'` lists: each invited person's reply, `status` ∈ `invited · going · maybe · declined`. Declining removes the person from `members` but keeps the row. See [events](../features/events.md). |
| `parentList` | ObjectId → List \| null | Set on a list created inside another (an event's shopping list or guest list, a project's packing list, an event within an event; `POST /lists/:id/sub-lists`). It shows on the parent, not in the Lists tab, and is deleted/archived with it. See [events](../features/events.md#lists-inside-an-event). |
| `archivedAt` | Date \| null | Soft-delete marker; archived lists (e.g. deleted workout programmes) are hidden from `GET /lists` but retained. Set via `PATCH /lists/:id/archive`. |
| `assignment` | `{ sourceList, trainerClient, client, assignedAt, status, endedAt, clientCanEdit }` | Set on a trainer's per-client programme copy; null fields on templates. `status` `current` (default) · `past` — one current programme per client; `endedAt` set when it becomes past. `clientCanEdit` (default `true`): the client may edit their copy; `false` locks it (not settable yet). See [TrainerClient](#trainerclient). |
| `receivesSupportTickets` | Boolean | The one list bug report tickets are mirrored to. Set only by `scripts/supportTicketsList.js`, not editable through the API, and only honoured on an admin's list |

**ListItem sub-document:**

| Field | Type | Notes |
|---|---|---|
| `task` | ObjectId → Task | Required |
| `instruction` | String | Context note for this task in this list |
| `order` | Number | Sort position |

---

## Task

**File:** `backend/src/models/Task.js`

| Field | Type | Notes |
|---|---|---|
| `title` | String | Required |
| `description` | String | |
| `type` | ObjectId → Type | Custom type |
| `owner` | ObjectId → User | Required |
| `assignees` | [ObjectId → User] | Who should complete it |
| `list` | ObjectId → List | The list this task **belongs to**. Every list view and query reads this |
| `subList` | ObjectId → List | Optional. The list this task **opens** (e.g. "Wedding website" on the wedding opens the website project). Must be a list the user can access, never the task's own list. See [sub-lists](../features/task-list-system.md#nested-lists-sub-lists) |
| `isPrivate` | Boolean | Only the owner sees the task, even on a shared list (e.g. a private list linked from a group event). Filtered out of `GET /lists/:id` and plan suggestions for everyone else. Default `false`. |
| `rsvp` | Sub-doc | Only on rows of a `guests` list: `{ status: yes·no·pending, externalId, party, dayAfter, dietary, note, respondedAt }`. Unique per `{ list, rsvp.externalId }`. See [guest lists](../features/guest-lists.md) |
| `ticket` | ObjectId → Ticket | Set on the task that mirrors a bug report on the Support Tickets list. See [bug reports](../features/bug-reports.md#support-tickets-list) |
| `state` | String enum | `todo` · `in_progress` · `done` |
| `deadline` | Date | |
| `startTime` | Date | |
| `priority` | Number | 1–5 (persisted via create/update) |
| `effort` | Number | Estimated minutes (persisted via create/update) |
| `recurrence` | String enum | `daily` · `every-other-day` · `weekly` · `bi-weekly` · `monthly` · `quarterly` · `bi-annually` · `annually` |
| `schedule` | Object | `type`, `daysOfWeek`, `dayOfMonth`, `startDate`, `endDate` |
| `metadata` | Object | Flexible per-task data (see below) |
| `templateRef` | ObjectId → ItemTemplate | Source template |
| `parent` | ObjectId → Task | Sub-task / nested list link |
| `eventSchedule` | Object \| null | Present ⇒ the task is a **recurring, time-slotted event** (see below and [Recurring Events](../features/recurring-events.md)) |
| `linkedEvent` | ObjectId → Task \| null | The event task this task preps for / belongs to (practice → lesson). Indexed. |
| `rotation` | `{ members: [User], turn }` \| null | Chore rota: `members[turn]` is the sole assignee; a completion passes the turn on (`utils/rotation.js`, [family lens](../features/family-lens.md)). |
| `checkOf` | ObjectId → Task \| null | This task checks another (a parent checking a child's homework). Indexed. |
| `sortOrder` | Number | |
| `sharedCompletion` | Boolean | Mark done for all group members when one completes |
| `isTemplate` | Boolean | |
| `listTemplateType` | String | e.g. `household-chores` |
| `listTemplateTaskKey` | String | e.g. `clean_kitchen` |
| `archivedAt` | Date \| null | Soft-delete marker; archived tasks (e.g. deleted workout sessions) are hidden from list/session queries but retained with children + completion history. Set via `PATCH /tasks/:id/archive`. |

**Task.eventSchedule fields** (occurrences are expanded on read by `utils/eventOccurrences.js`, never stored):

| Field | Type | Notes |
|---|---|---|
| `daysOfWeek` | Number[] | JS weekdays (0 = Sunday); at least one |
| `intervalWeeks` | Number | 1 = weekly … 4; anchored on the Monday of `startDate`'s week |
| `startTime` | String `HH:mm` | Local wall-clock time in `timezone` (stays put across DST) |
| `durationMinutes` | Number | 5–1440, default 60 (mirrored to `effort`) |
| `timezone` | String | IANA zone, e.g. `Europe/Amsterdam` |
| `startDate` / `endDate` | String `YYYY-MM-DD` | Series bounds; `endDate` optional |
| `location` | String | Optional |
| `exceptions[]` | `{ date, status: 'cancelled'\|'moved', newDate?, newStartTime? }` | Per-occurrence overrides keyed by the **original** local date; server-owned (`PUT /events/:id/occurrences/:date`) |

**Task.metadata fields:**

| Field | Domain |
|---|---|
| `quantity`, `unit`, `category`, `lastPrice` | Shopping |
| `sets`, `reps`, `weight`, `duration` | Workout |
| `targetMinutes`, `difficulty` | Learning |

For workout exercises, `metadata.workout` holds the full extended structure — see [`features/workout.md`](../features/workout.md). Exercise **templates** (`isTemplate: true`) additionally carry structured classification on `metadata.workout.muscleGroups` (an array — an exercise can hit several groups, e.g. push-ups → chest + triceps; legacy singular `muscleGroup` still read as a fallback) and `metadata.workout.equipment`, which the exercise-bank picker filters on (backfilled for existing templates via `backend/src/scripts/backfill-exercise-muscle-groups.js`).

---

## Note

A title + body on a list, optionally on one of its items or a workout session. See [Notes](../features/notes.md).

| Field | Type | Notes |
|---|---|---|
| `title` | String | Required, ≤ 120 chars |
| `body` | String | ≤ 5000 chars, default `''` |
| `author` | ObjectId → User | Required |
| `list` | ObjectId → List | Required; access follows this list. Set from `task` / `workoutSession` when attached to one |
| `task` | ObjectId → Task | Item the note is on, or `null` |
| `workoutSession` | ObjectId → WorkoutSession | Session the note is on, or `null` |
| `visibility` | `private` \| `shared` | Default `private`: only the author sees it. `shared`: everyone on the list |
| `clientRef` | String | Optional client key; unique per author, makes a re-sent create idempotent |

Indexes: `{ list, createdAt }`, `{ task, createdAt }`, `{ workoutSession }`, unique `{ author, clientRef }` (when set). Deleted with their list or item.

---

## TaskCompletion

**File:** `backend/src/models/TaskCompletion.js`

| Field | Type | Notes |
|---|---|---|
| `task` | ObjectId → Task | Required |
| `user` | ObjectId → User | Who completed it |
| `list` | ObjectId → List | Context list |
| `completedAt` | Date | |
| `skipped` | Boolean | |
| `notes` | String | |
| `executionData` | Object | Rich tracking (see below) |
| `metadata` | Object | Legacy field, kept for compatibility |

**executionData fields:**

| Field | Notes |
|---|---|
| `sets[]` | Per-set logs: `setNumber`, `weight`, `reps`, `rpe`, `duration`, `restTime`, `notes`, `completedAt` |
| `totalDuration` | Seconds |
| `startTime`, `endTime` | ISO strings |
| `subtasksCompleted` | Array of subtask IDs |
| `difficultyRating` | 1–5 |
| `qualityRating` | 1–5 |

---

## ItemTemplate

**File:** `backend/src/models/ItemTemplate.js`

Reusable task bank entries. Public templates are visible to all users; private templates are creator-only.

| Field | Type | Notes |
|---|---|---|
| `title` | String | Required |
| `description` | String | |
| `category` | String enum | `exercise` · `chore` · `shopping-item` · `project-task` · `general` |
| `isPublic` | Boolean | Default: false |
| `creator` | ObjectId → User | Required |
| `tags` | [String] | Searchable |
| `defaultMetadata` | Object | Default parameters (sets, reps, duration, etc.) |
| `usageCount` | Number | Incremented when a Task references this template |

---

## DailyPlan

**File:** `backend/src/models/DailyPlan.js`

"Today's plan": the user's execution list for a specific day.

| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → User | Required |
| `date` | Date | Normalised to midnight UTC |
| `items` | [DailyPlanItem] | Ordered planned tasks (quick-add creates a minimal Task here) |
| `userConfirmed` | Boolean | User has reviewed and confirmed the plan |

**DailyPlanItem sub-document:**

| Field | Notes |
|---|---|
| `task` | ObjectId → Task |
| `order` | Sort position |
| `status` | `planned` · `in_progress` · `completed` · `skipped` |
| `startedAt`, `completedAt` | ISO strings |
| `notes` | Per-item note |

---

## WeeklyPlan

**File:** `backend/src/models/WeeklyPlan.js`

High-level week view. One document per user per week.

| Field | Type | Notes |
|---|---|---|
| `user` | ObjectId → User | Required |
| `weekStartDate` | Date | **Monday**, normalised to 00:00:00 UTC (weeks run Mon → Sun) |
| `intentions` | [WeeklyIntent] | "Do X ×N this week"; seeded from lists' `weeklyQuota` on creation |
| `capacity` | WeeklyCapacity | Lightweight per-week context (does not yet drive ranking) |
| `items` | [WeeklyPlanItem] | Tasks assigned to days |
| `userConfirmed` | Boolean | |

**Compound index:** `{ user: 1, weekStartDate: 1 }` — enforces one plan per user per week.

**WeeklyPlanItem.estimatedDay:** `0` = Sunday … `6` = Saturday (JS day-of-week convention, kept so day comparisons stay valid even though the week window starts Monday).

**WeeklyIntent:** `{ list?: ObjectId → List, label?, targetCount (0–21), fromQuota }` — references a quota list *or* carries a free-text label.

**WeeklyCapacity:** `{ energy?: 'low'|'medium'|'high', away?, focus?: string[], sundayMode?: 'prep'|'rest'|'social', notes? }`.

---

## WorkoutSession

**File:** `backend/src/models/WorkoutSession.js`

One session = one user performing one workout day.

| Field | Notes |
|---|---|
| `user` | ObjectId → User |
| `workoutDay` | ObjectId → Task (the day task) |
| `phase` | ObjectId → List (the phase list) |
| `startTime`, `endTime` | Dates |
| `duration` | Total minutes |
| `status` | `in_progress` · `completed` · `abandoned` |
| `totalExercises`, `completedExercises`, `skippedExercises` | Progress counters |
| `notes` | String |
| `overallRPE` | 1–10 |
| `personalRecords[]` | `{ exercise, type, value, previousBest }` |

**Indexes:** `{ user: 1, startTime: -1 }`, `{ workoutDay: 1 }`, `{ status: 1 }`

---

## ExerciseLog

**File:** `backend/src/models/ExerciseLog.js`

Set-by-set log for one exercise within a WorkoutSession.

| Field | Notes |
|---|---|
| `user` | ObjectId → User |
| `workoutSession` | ObjectId → WorkoutSession |
| `exercise` | ObjectId → Task |
| `sets[]` | `{ setNumber, weight, reps, rpe, completed, notes, timestamp }` |
| `completed`, `skipped` | Boolean |
| `skipReason` | String |

**Index:** `{ user: 1, exercise: 1, 'sets.timestamp': -1 }`

---

## Notification

**File:** `backend/src/models/Notification.js` · **Shared type:** `AppNotification` (`packages/shared/src/types.ts`)

See [`features/notifications.md`](../features/notifications.md) for full detail and the [Notifications API](api-reference.md#notification-types) for the `AppNotification` / `NotificationInvitation` field breakdown.

---

## Group

**File:** `backend/src/models/Group.js`

A **Group** is a named collection of people, not content. It is distinct from a List.

| Field | Notes |
|---|---|
| `name` | Required |
| `type` | `household` · `family` · `friends` · `organisation` (`family`: parents are admins; see [web dashboard](../features/web-dashboard.md) family lens) |
| `users` | All members |
| `admins` | Members with management rights |
| `owner` | Creator |
| `defaultCurrency` | ISO 4217 code for the kitty, default `EUR` (single currency per group in v1) |

**Relationship to Lists:** A Group will scope multiple shared Lists (e.g. a household Group owns a Shopping List, a Chores List, a Holiday Itinerary). `List.group` holds the association (set by the household wizard and the persona seed; `GET /groups/:id/lists` reads it). The web group page (`/groups/:id`) shows them. Do not collapse Group into List; they serve different roles.

---

## Expense and Settlement (group kitty)

**Files:** `backend/src/models/Expense.js`, `backend/src/models/Settlement.js` · maths in `backend/src/utils/ledger.js`

A Group's cost-splitting ledger. Amounts are **integer minor units** (cents), always in
the group's `defaultCurrency`. Balances are derived from these rows on read, never stored.
Rows are never deleted: a mistake is voided (`voidedAt`) and re-entered.

| Expense field | Notes |
|---|---|
| `group`, `description`, `amount`, `currency` | `amount` > 0, whole cents |
| `paidBy` | Member who paid |
| `splitType` | `equal` (leftover cents to the lowest ids) · `exact` |
| `participants` | `[{ user, owed }]`, `owed` sums to `amount` |
| `category`, `date` | Optional label; when it happened |
| `createdBy`, `voidedAt`, `voidedBy` | Who added it; voiding |

| Settlement field | Notes |
|---|---|
| `group`, `from`, `to`, `amount`, `currency` | `from` paid `to` back |
| `method`, `date` | Optional (bank transfer, Tikkie…) |
| `createdBy`, `voidedAt` | |

---

## TrainerClient

**File:** `backend/src/models/TrainerClient.js` · see [Trainer Portal](../features/trainer-portal.md)

| Field | Type | Notes |
|---|---|---|
| `trainer` | ObjectId → User | Required; all trainer queries scope by it |
| `clientUser` | ObjectId → User \| null | Linked account (set when the email matches a user) |
| `name` | String | Required |
| `email`, `phone` | String \| null | Unique per trainer on `email` |
| `goals`, `notes` | String | |
| `status` | String enum | `invited` · `active` · `archived` |
| `billing` | sub-doc | `{ provider, externalCustomerId, plan, rate (minor units), currency, sessionsRemaining, status }` — reserved for the planned payments integration |

Trainer **appointments** are Tasks with `metadata.appointment = { trainerClient, durationMinutes, location, kind, notes }` (no separate collection).

---

## IntegrationToken

A credential an outside system (an n8n workflow) uses to write to one list. See [guest lists](../features/guest-lists.md#integration-api).

| Field | Type | Notes |
|---|---|---|
| `name` | String | Required, ≤100 |
| `owner` | ObjectId → User | The list admin who created it; writes are made as them |
| `list` | ObjectId → List | The only list a list-scoped token (`guests:write`) can write to. Null for `tickets:triage` |
| `scopes` | [String] | `guests:write` (list-scoped) · `tickets:triage` (admin-owned, no list) |
| `tokenHash` | String | SHA-256 of the token; unique; `select: false`. The plaintext is never stored |
| `prefix` | String | First 10 characters (`ikt_…`), for telling tokens apart |
| `lastUsedAt` | Date | Updated on each authenticated request |
| `revokedAt` | Date | Set on revoke; revoked tokens are refused |

---

## Ticket

A bug report and its triage. See [bug reports](../features/bug-reports.md).

| Field | Type | Notes |
|---|---|---|
| `number` | Number | Unique, from `Counter` `ticket` ("#12") |
| `title` · `description` · `expected` | String | ≤200 · ≤5000 · ≤2000. Written by the reporter: untrusted |
| `severity` | String enum | `minor` · `annoying` · `blocking` |
| `reporter` | ObjectId → User | Never exposed to triage |
| `context` | `{ platform, appVersion, screen, device }` | Captured by the app |
| `status` | String enum | `new` · `triaging` · `valid` · `invalid` · `needs_info` · `fix_proposed` · `fixed` · `closed` |
| `claimedAt` | Date | Set while `triaging`; claims expire after 30 minutes |
| `assessment` | `{ verdict, summary, reasoning, suspectedArea, confidence, assessedBy, model, assessedAt }` | `assessedBy`: `claude-api` · `claude-code` · `human` |
| `fix` | `{ issueUrl, branch, prUrl, updatedAt }` | |
| `events` | `[{ at, type, by, note }]` | Append-only trail: reported, claimed, assessed, fix, released, fixed/closed |

## Counter

Named atomic sequences (`{ _id: name, seq }`); `Counter.next('ticket')` numbers tickets.

---

## Migrations

Migration scripts are in `backend/src/migrations/` and are numbered sequentially. Run them manually with `node src/migrations/<file>.js` from the `backend/` directory.

| File | Change |
|---|---|
| `001-groups-to-lists.js` | Converted Group records to List |
| `002-add-default-todo-lists.js` | Seeded default lists per user |
| `003-rename-shopping-lists-to-messages.js` | Type rename |
| `004-add-colors-to-lists.js` | Added colour field |
| `005-convert-colors-to-numbers.js` | Migrated hex → numeric index |
