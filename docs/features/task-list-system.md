# Task & List System

## Overview

The task and list system is the core of Shelf. Users create **tasks** and organise them into **lists**. Lists can be shared, nested, and templated. A task can represent either a single piece of work or the completion of an entire sub-list.

---

## Lists

### Types

A list's type says **how it behaves**: whether it ends, what its date means, and how its items get ticked off. There is one field, `List.type`.

| Type | Behaves like | Ends? | Date | Examples |
|---|---|---|---|---|
| `hobby` | Something you keep doing, with an optional weekly target ("×3 a week") decided on the day; tasks offer timed practice | Never | None | Jiu jitsu, Gym, Piano, Music, App development |
| `project` | An outcome made of steps; progress shown as done / total | When its tasks are done | Optional due-by | Wedding website, Shelf, a music track |
| `event` | Something that happens at a time, with optional prep tasks before it | When it's over | Start, optional end | Wedding, Paris weekend, Luke's birthday |
| `household` | Shared, repeating chores; suggests whose turn it is | Never | None | Home |
| `shopping` | Items to buy: tick off in the shop, then reset | Never | None | Groceries |
| `workout` | A programme of sessions; a session logs sets and reps | Never | None | Knee – Phase 2 |
| `standard` | A plain to-do list; where quick captures land | Never | None | To Do |
| `guests` | An event's guest list: one row per guest with an RSVP; a reply checks them off. Created from the event, not the Lists screen | With its event | None | Our wedding guests |

Guest lists, their RSVP fields and the integration API that fills them: [Guest lists](guest-lists.md).

`learning` is folded into `hobby`. The app no longer offers it, shows any remaining learning lists under Hobbies (`listCategory`), and offers practice on both (`offersPractice`). `backend/src/scripts/foldLearningIntoHobby.js` converts stored lists (dry run by default, `--apply` to write).

Rules of thumb:
- **Does it end?** If it never ends it's a hobby; if it can be finished it's a project.
- **Does it need prep?** If so, make an `event` list. If it's just a time (pints on the 21st), use a dated task on To Do.

List type determines which UI wizard is offered at creation time, and which metadata fields are shown on tasks. It is also the **single taxonomy** shared across the mobile UI: the Lists screen sections, the "select existing task" picker categories, and the "My Tasks" grouping all read from `mobile/src/utils/listCategories.ts`, so they never drift apart. There is no separate "Focus"/"Hobby" catch-all bucket — every task is grouped under its real list. (Deep-work "Focus" sessions are a **task type** (`itemType: 'focus'`) with a Pomodoro timer on the task's page; see [`docs/future/focus-pomodoro-task-type.md`](../future/focus-pomodoro-task-type.md).)

### Deadlines (event-style lists)

A list can carry an optional `deadline: Date`. Set it when the list models a dated thing — a wedding, a holiday, a project milestone — with tasks (book flights, clean suit, finalise guest list) that all roll up to the same date.

This is how the app models "events" without introducing a separate top-level entity: an event is just a list with a deadline, sharing inherited from the existing list `members`/`admins`/`group` machinery.

An event list with no tasks is just a calendar entry, used for something to keep in mind rather than prepare for (a birthday, a weekend away).

**Start and end:** `deadline` is the start and `endsAt` the optional end, so a trip (Sat 5 – Mon 7) or a timed event (19:00–23:00) spans its days on the calendar. `allDay` keeps its meaning for both ends, and a timed multi-day event shows its time on the first day only. Events set both ends in the event form, or the new-list form with type **Event** (the same fields). Other lists have only a **Deadline**: a date, then an optional **Due at a set time** (`DeadlineFields`); with no time they're saved `allDay: true`, and the calendar shows the time only when there is one.

The daily-plan suggestion algorithm boosts tasks from lists with a deadline within 14 days, ordered closest-deadline first. See [Planning → Rollover Review](planning.md#rollover-review) and the `daysUntilDeadline` field returned by [`GET /daily-plan/suggestions`](../architecture/api-reference.md#daily-plan).

### Weekly quota (default-week targets)

A list can also carry `settings.weeklyQuota: number` — a target for how many completions from this list should happen per week. Examples:

- A "Jiu jitsu" list with `weeklyQuota: 3` → "do JJ 3× per week"
- A "Gym" list with `weeklyQuota: 2` → "go to the gym 2× per week"
- A "Piano" list with `weeklyQuota: 7` → "play every day"

Quotas are completion counters, not slot reservations: any `TaskCompletion` against any task in the list (this week, not skipped) counts toward progress. There's no calendar of "JJ on Tuesday vs Thursday" — the user picks when, the app counts.

Progress is exposed via [`GET /lists/quota-status`](../architecture/api-reference.md#lists) and shown under "Weekly targets" on the mobile **Your week** overview.

Week boundary: Sunday 00:00 UTC → next Sunday 00:00 UTC, matching `WeeklyPlan`.

### Practice sessions (hobby lists)

Tasks on lists of type `hobby` (and legacy `learning`) get an extra **Start practice** CTA on `TaskDetailScreen`. Tapping it opens `ActivePracticeScreen` — a full-screen stopwatch with a "what did you work on?" notes field and a Finish button.

On finish, the screen calls the existing `POST /completions/tasks/:taskId` endpoint with:
- `notes` — what the user typed
- `metadata.minutesPracticed` — elapsed seconds, rounded up to nearest minute (minimum 1)

There is **no separate PracticeSession model** — practice is just a `TaskCompletion` with metadata, which means:
- It feeds the weekly quota counter for free (e.g. "Piano practice" with `weeklyQuota: 7` ticks up by 1 each session).
- It shows up in normal completion history alongside other completions.
- The 30-second floor on the Finish button stops accidental zero-duration logs.

Components:
- Mobile: `mobile/src/screens/ActivePracticeScreen.tsx`, navigated via `RootStackParamList.ActivePractice`.
- TaskDetail entry point: `components/task-detail/StartPracticeButton`, shown when `task.state !== 'done'` and `offersPractice(list.type)`.

### Groups and Lists

**Group** = a named collection of people (`household`, `friends`, `organisation`). Members, admins, and an owner. No tasks live directly on a Group.

**List** = a named collection of tasks. Has its own `members` and `admins` for access control.

The intended relationship: a Group scopes multiple Lists. A family Group has a Shopping List, a Chores List, a Holiday Itinerary — all shared with the same people. This `List → Group` association is a planned backend feature (see `GroupDetailScreen` TODO).

**Common sharing patterns:**

- **Family** — create a household Group, then share a Shopping List and Chores List with the group
- **Trainer → athlete** — trainer creates a workout List, adds the athlete as a member
- **Teacher → student** — homework as tasks in a shared List
- **Couple** — shared chores List with tasks assigned to each person

### Nested Lists (sub-lists)

A task can **open another list**. The item is a normal task on its parent list, so it can be planned, dated and completed, and it points at a child list that holds the detail:

```
Our wedding (event)
  ├─ Apply for nulla osta (Task)
  └─ Wedding website (Task) ──opens──► Wedding website (project)
                                          ├─ RSVP form
                                          └─ Our story page

Music (hobby, ×2 a week)
  ├─ Oro mo bhadin (Task) ──opens──► Oro mo bhadin (project)
  └─ Acid bodhran set (Task) ──opens──► Acid bodhran set (project)

To Do
  └─ Go to Tesco (Task) ──opens──► Groceries (shopping)
```

A task has two list links:

| Field | Meaning |
|---|---|
| `list` | The list the task **belongs to**. Every list view and query reads this. |
| `subList` | The list the task **opens**. The row shows the child's progress (3/7) and tapping it opens the child. |

- **Setting it:** mobile task form → Organise → **Opens a list**; web task page →
  **Opens a list**. The own list is excluded from the picker.
- **Rules:** the target must be a list you can access and not the task's own list
  (`utils/subLists.subListError`, 400 otherwise). Cycles are harmless: progress and
  targets only look one level down.
- **Reading it:** `GET /lists/:id` and `GET /tasks/:id` return `subList` as
  `{ _id, name, type, color, done, total }`, or `null` if you can't see it
  (`attachSubLists`). Clients read it with `subListOf` / `subListProgressLabel`
  (shared) and render `SubListChip` (mobile) / `SubListLink` (web).
- **Project page (mobile).** A `project` list opens `ProjectOverview`
  (`mobile/src/components/project-overview/`), split by `partitionProjectTasks`
  (shared): notes, then **Lists** — each list it opens is a collapsible card (like a
  note) with its progress bar; expanding it loads the child (`GET /lists/:id`) to tick
  items off, add one inline, show done ones or open the full list — then **Events**
  (dated event sub-lists and recurring events), then **Tasks** that stand on their own
  (done ones folded). The header summarises it (`projectSummaryLabel`: "2 lists · 3 open
  tasks") and its + menu matches the event page: Task, Note, List (to-do or shopping,
  `POST /lists/:id/sub-lists`), Event. The sections have no add buttons of their own.
- **Lists inside any list (web).** Rows that open a list stay on the project board and in the
  list layout, drawn as list cards: name, progress and a bar, expanding on click to tick items,
  add one inline, show done ones or open the list (`frontend/src/components/SubLists/`,
  `ProjectBoard/BoardListCard`). Their column comes from their items (`boardStateOf` /
  `subListState`, shared): **Done** when every item is, **In progress** once any item is done,
  in progress or on your plan today (`active` in the summary), else **To do**. Dragging one to
  another column pins it there (`boardPinned`), whatever its items do. The header's **+ List**
  adds one (`NewSubListModal`); the event page's lists use the same cards after its guest list
  panel.
- **Web list page layout.** `ListView` is a shell (`ListHeader`, `AddToListModal`, dialogs) over
  `ListContent`: the header carries the type badge, a summary ("1 list · 3 open items"), a
  settings icon and one **+** (Item, Note, List; Event on projects and hobbies), like mobile and
  the event page. Items sit in one card (`ListTaskRow`: checkbox, due/overdue badge, who, notes),
  done ones folded. Household-chores lists get a card per room (`groupByRoom`, shared);
  hobbies with a weekly target show `WeeklyTargetCard`; workout lists get their own programme
  page (see [workout](workout.md)).
- **Lists inside any list (mobile).** Every list page shows the lists it opens the same
  way, through `SubListsSection` / `SubListCard` (`mobile/src/components/sub-lists/`):
  to-do, shopping, household and hobby pages put them above their items (events inside
  a list open their own page instead of expanding), and the event page uses the cards for
  its shared and private lists, after the guest list panel. Their + menus add a **List**
  (`NewSubListModal`); notes and lists have no header add buttons on these pages.
- `filedListId` was removed: it duplicated `list` and nothing read it.
- **Lists tab shows top-level lists only.** `GET /lists` gives each list `openedFrom`
  (your lists with a row opening it) and, for lists made inside another,
  `parentList`. `topLevelLists` (shared) hides any list reached from another of your
  lists, so Groceries above shows under To Do, not on its own. A list whose parents
  you can't see still shows, and lists that only open each other both show.
- **Making a list inside another**: `POST /lists/:id/sub-lists` creates the child and
  its row in one go (`parentList` set), shared with the parent's people or private.
  Events use it for their lists and for events within them; see
  [events](events.md#lists-inside-an-event).

Not yet: the legacy list-format task types (`workout-list`, `shopping-list`) still
create an items list and set it as the task's `list` on create; moving that to
`subList` is a follow-up.

**Weekly targets roll up:** a hobby's `settings.weeklyQuota` counts completions on its own tasks **and** on the lists it opens (`openedListsFor` in `GET /lists/quota-status`). "Music ×2" ticks when you work on any music project. "Gym ×2" opens the trainer-owned Knee – Phase 2 programme, so finishing a session counts without changing the physio's list. Finishing a workout already ticks it off today's plan, and that records the completion (`useMarkWorkoutOnPlan`).

### Colours

List colours are stored as an integer index into the palette defined in `backend/src/config/listColors.js`. Never store hex or colour names directly in the database.

---

## Tasks

### States

```
todo  ──►  in_progress  ──►  done
  ▲                           │
  └───────────────────────────┘  (can revert)
```

### Key Fields

| Field | Notes |
|---|---|
| `title` | Required |
| `assignees` | One or more users responsible |
| `deadline` | Due date |
| `effort` | Estimated minutes |
| `priority` | Numeric; higher = more urgent |
| `recurrence` | `daily` · `weekly` · `bi-weekly` · `monthly` · ... |
| `metadata` | Domain-specific data (shopping, workout, learning) |
| `templateRef` | Source `ItemTemplate` if created from bank |
| `parent` | Parent task (for sub-tasks) |
| `sharedCompletion` | If `true`, completing it for one member completes it for all |

### Recurrence

When a recurring task is marked `done`, a new `todo` instance is created for the next occurrence. The completion is recorded in `TaskCompletion` for history.

---

## Template Bank (Item Templates)

The template bank lets users search and reuse common task definitions without typing from scratch.

### How it works

1. User searches the bank (e.g. "bench press")
2. Selects a template → customises parameters for their list (sets, reps, weight)
3. A `Task` is created with `templateRef` pointing to the `ItemTemplate`
4. The template's `usageCount` increments
5. Next user searching for "bench press" sees the same template (and their own private ones)

Templates are either **public** (visible to everyone) or **private** (creator only).

**Seeded templates:** 10 exercises, 5 chores, 5 shopping items. Run `node src/scripts/seedItemTemplates.js` from `backend/`.

---

## List Templates (Wizards)

List templates are opinionated creation flows for common list types. They differ from item templates — they create an entire `List` with pre-selected `Tasks`.

**Current wizards:**

- **Household Chores** (`household-chores`) — select rooms, choose tasks, set recurrences; supports sharing
- **Workout Builder** — guided phase/day/exercise selection
- **Daily Plan Wizard** — guides user through planning their day from existing tasks and weekly plan

**API:** `POST /api/list-templates/create`

### Creating a list (mobile)

One flow for every entry point (Today's + menu, Lists, a group's page via
`CreateListWizard { groupId }`). Page 1 is the same for every type: **type, name and
optional description**. The Type chips name one list ("Workout", "Project", "Event"), Event
first. Page 2 onwards is that type's own wizard:

| Type | After page 1 |
|---|---|
| **Event** | The event form, pushed on top (`EventForm { title, description, fromWizard }`): one-off, recurring or deadline, with the date. **Back** returns to page 1; saving replaces both screens with the new event. See [events](events.md#creating-an-event) |
| **Workout** | Single session or programme (`WorkoutSetupChoice`), then the builder |
| Everything else | The generic wizard: **Items** (optional; type or find saved items) → **When & who**: optional deadline (a date, then an optional time) and weekly target, then just me or a group, then optionally who does what |

Headers: page 1 has none (the type chips and fields say what it is) and its back link is
**Cancel**. Every later page, in every type's wizard, is titled with the list's name and has
**Back**, which returns to the previous page (not out of the wizard).

The generic wizard covers every type without its own yet; each type is expected to get a
wizard of its own over time (household's existing `HouseholdWizard` is the obvious next).
Adding a list *inside* an event is the event's **+ → List**, not this wizard. Editing an
event from the wizard keeps its one-page form (`EventListDetails`).

**Description.** Every list can have an optional `description`, shown under the header
on its page (mobile `ListDescription` in the list, event and workout-programme headers;
web `components/ListDescription` in `ListHeader` and the event header). Every way of
making or editing a list has the field (`DescriptionField` on both platforms): the
new-list form, the event form (one-off and deadline; a recurring event's *Notes* are
the task's own), a list inside an event, editing an event or list (mobile: the list
form; web: **Edit event**, or a list's **Settings**). Lists made from a template
(household wizard, *Use Template*) get one by editing afterwards. A workout programme
takes one when it's created from the new-list form; there's no programme edit screen yet. State lives in
`components/list-form/` (`ListFormProvider` + pure `listFormReducer`); the steps
are built from the shared [form kit](../design/component-library.md#form-kit-mobile).
Choosing **Workout** branches to "single session or programme" and the workout
builder. The list-type enum is shared by the model and route validators
(`backend/src/config/listTypes.js`).

---

## Sharing & Assignment

### Individual sharing
User A creates a list and adds User B as a member. User A can assign specific tasks to User B via the `assignees` field.

### Group sharing
A `Group` (or more correctly, a `List` with multiple members) allows broadcast assignment. Example: a parent creates a chores list, adds three children; each chore is assigned to one child.

### `sharedCompletion`
When set to `true` on a task, the first member to complete it marks it done for everyone in the list.

---

## Access Control Summary

| Action | Owner | Admin | Member | Assignee |
|---|---|---|---|---|
| View list | ✓ | ✓ | ✓ | — |
| Add/remove tasks | ✓ | ✓ | (if `allowMemberAdd`) | — |
| Add/remove members | ✓ | ✓ | — | — |
| Complete task | ✓ | ✓ | ✓ | ✓ |
| Delete list | ✓ | — | — | — |
| View / update a task by id | ✓ | ✓ | ✓ | ✓ |

Task-level read and update checks live in `backend/src/utils/taskAccess.js`. A user passes if they are the task owner, an assignee, a member of the task's list, or a member of its legacy group. Archiving a task follows the same rule (or the programme edit rule on a workout programme); deleting a task is owner-only.

### Archive and delete

Lists and tasks are archived or deleted from their **settings**, not from a button on the page:

| | Web | Mobile |
|---|---|---|
| List | List settings → *Archive or delete…* (opens the archive/delete dialog; owner only, not on a default list) | Edit (pencil) → *Archive or delete*, or long-press it on the Lists tab |
| Task | *Settings* on task detail → Archive / Delete | Settings (⚙) on task detail → Archive / Delete |

Archiving hides it and keeps its history; **Archive** (web `/archive`, mobile More → Archive) lists archived lists, past events and archived tasks (`GET /tasks?archived=true`, newest first), each with *Restore*. Deleting asks first and can't be undone.

---

## Related Documents

- [Data Models — Task](../architecture/data-models.md#task)
- [Data Models — List](../architecture/data-models.md#list)
- [Template Bank API](../architecture/api-reference.md#item-templates-task-bank)
- [Planning System](planning.md)
