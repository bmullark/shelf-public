# Trainer Portal (web)

> Status: **v1 shipped on web** (branch `feat/trainer-portal`). Payments are
> designed but not built — see [Payments (planned)](#payments-planned).
> Companion docs: [workout.md](workout.md) (programme → session → exercise data
> model, player) · [web-workout-builder.md](../future/web-workout-builder.md)
> (history of the web builder).

The trainer portal turns the web app into a client-management tool for personal
trainers: they curate an exercise bank, build programmes with a drag-and-drop
builder (or import a spreadsheet), assign programmes to clients with per-client
tweaks, review client progress on charts, and book appointments that land in the
client's calendar and daily plan. Clients complete everything on mobile exactly as
before — the portal only produces the same `List(type: workout)` → session Task →
exercise Task structure the player already reads.

---

## Routes (web)

| Route | Page | Purpose |
|---|---|---|
| `/exercises` | `pages/ExerciseBank` | Browse/search/filter the bank; add an exercise |
| `/programmes` | `pages/Programmes` | Trainer's programmes (templates) + entry to builder/import |
| `/programmes/new` · `/programmes/:listId` | `pages/ProgrammeBuilder` | Drag-and-drop builder (create or edit, incl. a client's copy) |
| `/programmes/import` | `pages/ProgrammeImport` | Upload `.xlsx` → preview → import |
| `/clients` | `pages/Clients` | Stats, **Needs attention** strip (`attention.ts`: appointment today · no workout in 7+ days · no current programme · invite not accepted), client cards |
| `/clients/:clientId` | `pages/ClientDetail` | Client progress charts, current + past programmes, appointments, billing |
| `/clients/:clientId/sessions/:sessionId` | `pages/ClientSession` | One workout: prescribed vs performed per exercise |

All are linked from a **Coaching** group in the web sidebar (`components/Shell`), shown
**only to coaches** (`User.role === 'coach'`, `selectIsCoach`). Coach accounts come from the
**coach signup** page (`/coach/signup`: new account, or upgrade of an existing one with its
password) or an admin. See [admin-panel.md](admin-panel.md). Coaches land on `/clients`
(`LandingRedirect`, `PublicRoute`); non-coaches opening a coaching URL are sent to
`/coach/signup`. `useSyncProfile` refreshes the stored user so a role or payment status an
admin changed applies after reload. Gating is UI-only; `/trainer/*` data is already scoped
to the requesting trainer.

### Components (`frontend/src/components/coaching/`)

Built bottom-up; pages in `frontend/src/pages/*` are thin compositions and are
lazy-loaded (`routes/CoachingRoute.tsx`) so recharts/dnd-kit stay out of the main
bundle.

| Folder | Pieces |
|---|---|
| `ui/` | `PageHeader`, `Card`, `StatTile`/`StatGrid`, `EmptyState`, `FilterChips`, shared `coaching.module.css` |
| `exercise-bank/` | `useExerciseBank` (data + filter), pure `filterExercises`, `videoEmbedUrl` (YouTube/Drive → iframe), `ExerciseFilters`, `ExerciseTile`, `ExerciseDetailModal`, `CreateExerciseModal`, `MultiChipSelect` |
| `programme-builder/` | **Context + `useReducer`**: `ProgrammeBuilderProvider` / `useProgrammeBuilder`, pure `programmeBuilderReducer`, `supersets` (links ↔ groups), `programmeMapping` (`snapshotFromServer` → `stateFromSnapshot`, `planProgrammeSave` diff, `validateProgramme`), `useProgrammeLoader`, `useProgrammeSaver`, `useBuilderDnd`; UI `BuilderToolbar`, `BankSidebar`, `SessionTabs`, `SessionCanvas` → `SectionDropZone` → `SortableExerciseRow`, `ExerciseInspector` |
| `clients/` | `ClientCard`, `ClientFormModal`, `AssignProgrammeModal`, `ProgrammesCard` + `ProgrammeRow`, `AppointmentsCard` + `ScheduleAppointmentModal`, `BillingCard`, `RecentSessionsCard`, `format` |
| `session/` | `SessionSections` → `SessionExerciseRow` → `SetsTable`, `prescriptionText` |
| `charts/` | `AdherenceChart` (workouts/week), `ExerciseProgressChart` (weight & reps / e1RM / volume) built from `ProgressPanel`, `ChartFrame` (filters row + chart/table toggle), `ChartTooltip`, `DataTable` |
| `import/` | `UploadDropzone`, `ImportPreview` |

**Builder interactions:** drag a bank exercise into Warm-up / Main / Cooldown (or
press **+** to append to Main); drag a row's handle to reorder or move it between
sections; the link button supersets a row with the next (drawn with the pink
superset edge, labelled A1/A2); select a row to edit sets/reps/rest/RPE/tempo/notes
or **Swap** the movement (prescription kept). Saving diffs against the loaded
server state — new sessions are created, edited ones are reconciled, removed ones
are archived (completion history kept). A background refetch never overwrites
unsaved edits.

**Charts** are single-series in `--color-primary-500`, validated with the dataviz
palette script against the dark card surface; every chart has a hover tooltip and a
table view. **Weight & reps** are two stacked panels (top-set weight above, reps on
that set below) sharing the x-axis and hover crosshair (recharts `syncId`) rather
than one chart with two y-axes — kg and reps have unrelated scales, and a dual axis
makes their crossing points look meaningful when they are not.

---

## Data model

### `TrainerClient` (new collection)

A trainer's relationship with one client. A client may exist before they have an
account (`clientUser: null`, status `invited`). Adding a client with an email sends a
**trainer invitation**. The relationship links (`clientUser`, status `active`) only when
the client accepts: there is no auto-link by email. See **Client invites** below.

| Field | Type | Notes |
|---|---|---|
| `trainer` | ObjectId → User | Owner of the relationship; every query is scoped by it |
| `clientUser` | ObjectId → User \| null | Linked account; required for assignment/progress/appointments |
| `name`, `email`, `phone` | String | Profile as the trainer knows it |
| `goals`, `notes` | String | Free text shown on the client page |
| `status` | `invited · active · archived` | |
| `billing` | subdoc | Payments placeholder — see below |

Unique index on `{ trainer, email }`.

### Programme assignment = per-client copy

Assigning a programme **deep-copies** the trainer's programme List, its session
Tasks and their exercise Tasks into a new List:

- `owner`: trainer · `members`: `[trainer, client]` · session + exercise Tasks
  `assignees: [client]` (so the client can add a session to their daily plan —
  `addTaskToPlan` requires owner/assignee).
- `List.assignment = { sourceList, trainerClient, client, assignedAt, clientCanEdit }`
  marks it as a client copy; template lists have no `assignment`.
- On web, the coach's sidebar leaves client copies out (`isCoachClientCopy`); they're
  reached from the client's page under Coaching → Clients. The client's sidebar still
  shows their copy.

**Current vs past.** `assignment.status` is `current` or `past` (+ `endedAt`). A
client has one current programme: assigning a new one, or "Make current" on the
client page (`PATCH /trainer/clients/:clientId/programmes/:listId`), moves the
previous current copy to past. The client page shows the current programme first
and past ones with their date range; the client overview card names the current
programme.

Why a copy rather than a reference: per-client tweaks (swap an exercise, change
sets/reps) edit the copy in the normal builder and never mutate the trainer's
template or other clients' plans. It also needs **zero player changes** — the
client sees an ordinary workout List they are a member of. Completion history
stays attached to the copy's exercise Tasks.

**What the client sees (mobile).** Assigning sends a `programme_assigned`
notification that opens the programme. Today shows a **New programme** card
(`components/home/TrainingCard` + `useTrainingProgramme`) only while a coach-assigned
programme hasn't been started: there's no completed or in-progress session from it,
and it isn't on today's plan (`shouldShowTrainingCard`). The card shows a
"From {coach}" badge and the first session, and tapping it opens the programme. It
has no Start button. After that, training lives on the plan. A coach-triggered
reminder is planned in [trainer-workout-nudge](../future/trainer-workout-nudge.md).
When a session is on **today's plan**: the plan item itself then
renders as a training card (`components/home/WorkoutPlanItemCard`, picked by
`isWorkoutSession`) with the programme, coach badge, exercise count and an inline
**Start session**. The planners offer training too, through the shared
`components/training/` cards: the weekly wizard's **Priorities** step suggests
"Train N× this week" (`TrainingPriorityPrompt`), and its **Days** step and the
daily wizard suggest the next unplanned session in rotation (`TrainingSuggestion`
+ `pickNextUnplanned`), so you can lay out A, B, C across the week. A
coach-triggered "time to train" nudge is planned in
[`future/trainer-workout-nudge.md`](../future/trainer-workout-nudge.md).

**The client can edit their copy.** A coach's programme often needs changing
for one person: a piece of equipment they'll never have, or a session that
doesn't suit them. The client can rename the copy, describe it, reorder, add and
remove sessions, and change exercises (mobile **Edit programme** and **Edit
session**, see [workout.md](workout.md#editing-a-programme-mobile)). Because it's
the client's own copy, none of this reaches the trainer's template or other
clients. The trainer sees the changes on that client's copy.

`List.assignment.clientCanEdit` (default `true`) is the switch for a future
"lock this programme" option. Nothing sets it to `false` yet. When it is false,
the server refuses the client's structural writes (`backend/src/utils/programmeAccess.js`:
`canEditProgramme` for list rename/description, task create, task update of
title/description/type/metadata/sortOrder/parent/list, task delete and archive),
and the app hides Edit, Add session, delete and swap (`canEditProgramme` in
`packages/shared/src/utils/programmes.ts`, the same rule). Planning and logging
are never blocked: they don't change the programme.

Swapping inside a client copy uses the existing `buildSwappedExercisePayload`
(prescription preserved, movement identity replaced).

### Appointments = dated Tasks

An appointment is a `Task` owned by the trainer with `assignees: [trainer, client]`,
`startTime` + `deadline` (epoch-ms strings, both = start), and
`metadata.appointment = { trainerClient, durationMinutes, location, kind, notes }`.

Because it is a dated Task it already appears in **both** users' `GET /calendar`
range and is auto-seeded into the daily plan for that date
(`DailyPlan.getOrCreateForDate` picks up tasks whose `deadline` falls in the day)
— no calendar or plan changes needed. (Event *Lists* — the calendar's other dated
shape — are not seeded into daily plans, which is why appointments are Tasks.)

---

## Spreadsheet import

`POST /api/programmes/import` (multipart field `file`, `.xlsx`, ≤5 MB).
`?dryRun=true` parses and returns the preview without writing.

Pipeline (each step a small, separately-tested unit):

1. `utils/programmeSheet/workbookToSheets.js` — ExcelJS → plain
   `{ name, rows: [[{ text, hyperlink }]] }` (merged cells de-duplicated).
2. `utils/programmeSheet/parseProgrammeSheets.js` — **pure** parser (unit tested
   against a fixture shaped like the *Knee – Phase 2* workbook).
3. `utils/programmeSheet/importProgramme.js` — upserts bank exercises, creates the
   programme List + session + exercise Tasks.

### Recognised sheet format

The layout used by the trainer's coaching sheets (e.g. *Brian Mullark – Knee –
Phase 2.xlsx*). Column positions are discovered from each section's header row, so
shifted columns still parse.

- A sheet is a **session** when it contains a `PROGRAM` (or `TISSUE RELEASE`)
  marker. Sheets without one (e.g. `NUTRITION & LIFESTYLE`) are reported as
  skipped. Session title = sheet name (`DAY 1` → "Day 1").
- Section header rows: `Warm-up` → warmup section; `Set A`…`Set Z` → main
  section, setGroup letter from the header; a header with no label (tissue
  release) → cooldown.
- Exercise row: an id cell (`1`, `A1`…) + an exercise name cell. The name cell's
  **hyperlink** becomes `videoUrl`.
- Continuation rows (no id) carry the **per-set prescription** (reps / tempo / RPE
  for sets 2…n) and `- note` lines (coaching cues → `notes[]`).
- Values: `15"` → seconds; `before A2` rest annotations are dropped (the rest
  number comes from the first row); `X` tempo = explosive.

Per-set prescriptions are stored in `metadata.workout.perSet` and summarised into
the canonical strings (`reps: "12/10/8"`, `rpe: "8/9/10"`) when they vary, so the
existing player shows them unchanged.

### Exercise bank de-duplication

Each imported exercise is matched to the bank by case-insensitive title. New ones
are created as `isTemplate` exercise Tasks with `videoUrl`, equipment inferred from
the sheet's abbreviations (`DB` dumbbell · `BB` barbell · `KB` kettlebell · `SB`
swiss ball) and muscle groups via `config/muscleGroups.inferMuscleGroups`. Session
exercises reference their bank entry through `Task.type` (the existing builder
convention).

### CLI

```bash
cd backend && node src/scripts/importProgrammeSheet.js "<path.xlsx>" <ownerEmail> [--dry-run] [--name "Knee – Phase 2"]
```

Uses the same parser/importer as the endpoint; safe to re-run (an existing
programme with the same name for that owner is skipped).

---

## Client progress

`GET /api/trainer/clients/:id/progress?weeks=12` returns, for the linked client's
sessions on **trainer-owned** programme copies only (a trainer never sees a
client's private workouts):

- `summary` — completed sessions, sessions in the last 30 days, last session date,
  average session RPE, total volume.
- `weekly[]` — `{ weekStart, sessions, volume }` (drives the adherence bar chart).
- `exercises[]` — per exercise `{ name, points: [{ date, topWeight, topReps,
  volume, e1rm, reps }] }` (drives the progress chart; `topReps` = reps on the
  heaviest set; e1RM = Epley).
- `recentSessions[]` — last 10 with duration, RPE, programme/day name.

Aggregation is a pure function (`utils/clientProgress.js`, unit tested); the
controller only fetches.

### Workout breakdown

Each recent workout links to `/clients/:clientId/sessions/:sessionId`
(`GET /trainer/clients/:clientId/sessions/:sessionId`). Exercises are grouped
Warm-up / Main / Cool-down and labelled A1/A2… by superset; each shows the
prescription (sets × reps · RPE · tempo · rest) above the logged sets (weight,
reps, RPE; unfinished sets struck through), swaps ("Swapped from …"), skips with
reason, and exercise notes. Totals: volume, exercises logged, sets · reps,
duration/RPE. Pure builder: `utils/sessionBreakdown.js` (unit tested).

---

## Payments (planned)

Not built. The `TrainerClient.billing` subdocument reserves the shape so the UI can
show a placeholder card and nothing needs migrating later:

```js
billing: {
  provider: null,           // 'stripe' when implemented
  externalCustomerId: null, // Stripe customer id (on the trainer's connected account)
  plan: null,               // 'session_pack' | 'monthly' | 'per_session'
  rate: null,               // minor units (cents)
  currency: 'EUR',
  sessionsRemaining: null,  // for session packs; decremented by appointments
  status: 'none',           // 'none' | 'active' | 'past_due' | 'cancelled'
}
```

Recommended implementation: **Stripe Connect (Express accounts)** so each trainer
is paid directly and the platform can take an application fee; Stripe Checkout
for session packs / subscriptions; a webhook (`/api/billing/webhook`) updating
`billing.status`. Appointments with `kind: 'session'` decrement
`sessionsRemaining`. Invoicing and payment UI live on the client page's Billing
card.

---

## Demo / dev seed

```bash
cd backend && COACH_PASSWORD=... node src/scripts/seedCoachClient.js <coachEmail> "<Coach Name>" <clientEmail> [--programme "<name>"]
```

Creates (or reuses) a `role: 'coach'` user and an `active` `TrainerClient` link to
an existing user. `--programme` hands one of the client's own programmes to the
coach as a client copy (completion history untouched) and gives the coach an
unassigned template copy. Without `COACH_PASSWORD` a random password is printed.

---

## Client invites

Built on the token `Invitation` ([invitations.md](invitations.md)) with `type: 'trainer'`
and `trainerClient`. Service: `backend/src/utils/trainerInviteService.js`.

1. **Trainer adds a client** (`ClientFormModal`) → `issueTrainerInvite`: email via
   `sendTrainerInviteEmail` (existing-account vs sign-up wording) and, for existing users,
   a `trainer_invitation` notification. The modal then confirms, or shows the link to share
   by hand if email is off (`InviteSentNotice`).
2. **Client card / detail** show the invite state (`clientStatusLabel`: Invite sent ·
   expired · declined · revoked · Not invited · No email). `InviteCard` on the client page:
   **Send / Resend** (60 s cooldown), **Revoke**, **Copy link**.
3. **Client (mobile)** reaches `InviteAcceptScreen` from the push, the in-app notification,
   the email link, or the **"{coach} wants to coach you"** banner on Today
   (`CoachInviteBanner`, `GET /invitations/pending`). The trainer variant explains what the
   coach will see and offers **Accept coach / Decline**.
4. **New users** who sign up from the email link get the invite *attached* to their
   account, not auto-accepted. They accept it from the Today banner.

Until accepted the trainer can't assign programmes (`requireLinked`).

## Known follow-ups

- **Web invite landing page**: email links use `INVITE_WEB_BASE` or fall back to the
  `shelf://` deep link; a hosted `/invite/:token` page (with app-store fallback) is still a
  Track A follow-up.
- **Onboarding "Your coach" step**: part of the welcome wizard
  ([user-onboarding.md](../future/user-onboarding.md)).
- **Copies are independent branches** (decided). Optional push-to-copies sync is
  sketched in [programme-copy-sync.md](../future/programme-copy-sync.md).
- **Mobile trainer views** — portal is web-first by design.
- **Server-side role check**: `/trainer/*` doesn't require `role: 'coach'` (data is
  scoped per trainer, so this is UI tidiness, not a leak).
