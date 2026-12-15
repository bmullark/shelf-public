# Events

An **event** is a `List` with `type: 'event'` and a date: a dinner, a party, a trip,
a wedding, a marathon, exams. It is *not* a recurring event (a lesson every Tuesday,
see [recurring events](recurring-events.md)), though the two can meet: a marathon can
have weekly training runs leading up to it.

| | One-off event | Recurring event |
|---|---|---|
| Stored as | a `List` (`type: 'event'`, `deadline`, `endsAt`, `allDay`) | a `Task` with `eventSchedule` on a list |
| Holds | tasks, people and replies, admins, lists inside it, a guest list | prep tasks linked by `linkedEvent` |
| Dates | one start / end | expanded into occurrences on read; cancel or move one |
| Read by | `GET /calendar` (`lists`), `GET /lists` | `GET /events/occurrences`, `GET /calendar` (`occurrences`) |

## Creating an event

One form, on both platforms (mobile `EventFormScreen`, web `/events/new`), opened from:

| Entry | Starts as |
|---|---|
| Home **+** → List or event (wizard type Event), Lists → Events (empty), web Lists → **+ New event**, Calendar → **+ New event** | one-off, today |
| Tapping a calendar day | one-off, on that day (`date` / `?date=`) |
| A list's page (hobby/project edit menu → *Add event*, web **+ Event**) | one-off inside that list; a hobby starts on **Recurring** |
| An event's **+** → *Event* | one-off inside the event (no Recurring option) |
| The new-list form with type **Event** (mobile wizard, web Lists → **+ New List**) | one-off; see below |

**Type: One-off · Recurring · Deadline** switches the form.

- **One-off** shows name, *Belongs to* and the same **All day / Starts / Ends** fields as
  editing an event (`EventTimesFields`).
- **Recurring** shows the schedule form (weekdays, time, duration, how often,
  from/until, location, notes).
- **Deadline** (a hand-in, a bill, a booking) shows name, *Belongs to* and the due date,
  then an optional **Due at a set time** (`DeadlineFields`). It's saved as a `project`
  list with that `deadline` (`allDay: true` with no time). This replaces the calendar's
  old "Project, due by" quick-create.

The draft lives in the shared `eventFormReducer` (`kind`, `once`, `due`).
`toDatedListPayload` turns a one-off or deadline draft into `POST /lists`, or
`POST /lists/:id/sub-lists` when it belongs to a list, and the new list's page opens.

**From the new-list form.** Event is one of the list types. On mobile, the wizard's
first page (type, name, description) then opens the event form with the name and
description filled in, titled with the name, with **Back** to the wizard. The section under
the kind pills has no heading of its own. On web, pick an event you're on
under *Add to an event* and the list goes inside it: its kind (To-do · Shopping ·
Project) and who sees it, the same `EventSubListFields` as the event's **+ → List**,
then Items (no Share step: who sees it is already chosen). Leave it on *None: a new
event* and the form shows the event form's one-off fields (`OneOffEventFields` on mobile;
`BelongsToSelect` + `EventTimesFields` on web), then continues with Items and Share.

The fields are shared components so every way in looks and behaves the same:
`EventNameFields` / `BelongsToField`, `EventTimesFields`, `DeadlineFields` and
`EventSubListFields` (mobile `components/event-form/`, web `components/Events/`).

Background: [task & list system](task-list-system.md) · [data models](../architecture/data-models.md) ·
[API](../architecture/api-reference.md#event-people--lists-inside-an-event).

## The event overview

Opening an event from Lists or the Calendar shows the event overview, not the generic
list page: on mobile `ListDetailScreen` → `components/event-overview/EventOverview`, on
web `/lists/:id` → `components/EventOverview` (`pages/ListDetail/ListDetail.tsx` picks
it for `type: 'event'`). Mobile stacks the parts below top to bottom; web puts lists,
build-up and tasks on the left and your reply on the right (one column on
narrow screens). Both share the same helpers and endpoints.

| Part | What it shows |
|---|---|
| Header | Name, when (`eventWhenLabel`: "Sun 13 Dec, 19:00 – 23:00", "(all day)", multi-day ranges), then who's on it: the event's group in a pill when it belongs to one, otherwise overlapping initials (tap either for **People**), then the description if it has one. **Edit** (admins), **+** |
| Your reply | Going · Maybe · Can't go. "You're invited. Are you going?" until you answer. Hidden for the organiser. |
| Lists | The event's guest list panel (if any), then the lists inside it with progress. Private ones show 🔒 and "only you". |
| Build-up | Recurring tasks leading up to the event ("Repeats weekly until the event"). |
| Tasks | One-off tasks for the event. |

**People** (a dialog from the header: `EventPeopleModal`) lists everyone with their reply
and role (Organiser / Admin); admins tap or use the buttons on a person to make them
admin or remove them. *Going* uses the theme's accent so it suits every look.

The **+** menu (`AddToEventSheet` on mobile, the **Add** button's `AddToEventModal` on
web) has Task, [Note](notes.md), List and Event, plus People for admins. The "+" uses the theme's action colour (`IconButton variant="accent"`),
like Home's.

- **Task**: quick add. Mobile has *More options* (the full task form, where a repeat
  makes it build-up); web's dialog has a **Repeats** picker.
- **List**: the list form (`NewEventListModal`) picks the kind (To-do · Shopping ·
  Project · Guest list) and who sees it (*Everyone on the event*, admins only, or
  *Only me*). The name follows the choices ("Declan's dinner shopping", "My to-do")
  until you type your own. *Guest list* is for admins, once per event; see
  [guest lists](guest-lists.md).
- **Event**: the event form (one-off or deadline) made inside this event (a rehearsal
  dinner, "pay the deposit by Friday").
- **People** (admins): invite contacts or a whole group.

**Edit** (mobile: the list form as a single "Edit event" step; web: `EditEventModal`)
has name, **All day**, **Starts** (date + time) and **Ends** (date + time). No deadline
and no weekly target. On web the organiser can also delete the event there.
`eventTimesFromList` / `eventTimesToIso` (`packages/shared/src/utils/eventTimes.ts`)
convert between the saved list and the form: an end time with no end date ends the same
day, an end before the start is clamped to the start, and all-day events sit at local
midnight.

**Long-press** an event on the Lists tab or on Today (web: **⋯** on its card) for
**Archive** or **Delete** (organiser only; delete asks first). `ListActionsSheet` on
mobile, `ListActionsModal` on web.

**Invitations.** Mobile answers them from Notifications (`list_shared` with
accept/decline) or the event's reply bar. Web has no notifications page, so the Lists
page shows an **Invitations** card above your lists (`pages/Lists/EventInvitations`,
`pendingInvitations`) with Going · Maybe · Can't go; "Can't go" asks to confirm first,
as on the event page. A web-created event opens its page straight away so you can set
the date and add people.

## People, admins and replies

One concept, **People**, replaces "members" vs "guests" for everyday events:

- **Everyone on the event is a member.** They see it in their calendar, can open its
  shared lists, and can add private lists of their own.
- **Admins** (`List.admins`, plus the organiser, who is always one) can edit the
  event, add people and add shared lists.
- **Replies** live in `List.attendance[]`: `{ user, status, respondedAt }`, with
  `status` ∈ `invited · going · maybe · declined`.
  - Adding someone sets `invited` and sends a `list_shared` notification titled
    "Event invitation", which they can accept (→ `going`) or decline from
    Notifications, or answer on the event itself.
  - **Can't go** takes them off the event and its shared lists, so they stop getting
    its updates, but keeps their row so organisers see the answer.
  - Members added before replies existed count as going.

The guest list is separate and stays for organisers of large events, where most
guests aren't Shelf users and replies come from an outside RSVP form.

Shared helpers: `eventPeople`, `attendanceCounts`, `ATTENDANCE_LABELS`,
`partitionEventTasks`, `eventWhenLabel`, `suggestedListName`, `buildUpHint` and
`pendingInvitations` in `packages/shared/src/utils/eventPeople.ts`.
Backend: `controllers/eventPeopleController.js`, `utils/eventPeople.js`.

## Lists inside an event

These are [sub-lists](task-list-system.md#nested-lists-sub-lists): a task on the event
whose `subList` opens the list. `POST /lists/:id/sub-lists` creates both.

They belong to the event, not to your list categories: they carry
`List.parentList = <event id>` (guest lists too), and the Lists tab on mobile and web
shows only top-level lists (`topLevelLists`; any list opened from another of your lists
is left out the same way, see [nested lists](task-list-system.md#nested-lists-sub-lists)).
If you can no longer see the event (you left it but own a private list from it), the
list shows in the Lists tab on its own so it isn't lost. Deleting or archiving the event
deletes or archives its lists with it (`listLifecycleController`). Lists made inside an
event before `parentList` existed are linked by
`node src/scripts/backfillEventParents.js --apply` (only lists created together with
their row; an older list someone linked from an event stays standalone).

- **Shared** lists get every person on the event as a member (admins as admins). People
  added later join them, and people who leave or decline are taken off them
  (`sharedSubListIds`, `grantLists`, `revokeLists`).
- **Private** lists have only their creator, and the linking task has
  `isPrivate: true`, so nobody else sees the row (`visibleTaskFilter` in `GET /lists/:id`
  and plan suggestions).

Examples: a pot luck's shared "who's bringing what" checklist; the organisers' shared
shopping list for a dinner; a guest's private packing list for a group trip.

## On Today, and after the event

- **Today** shows the day's events above the plan (`DayScheduleList` on mobile,
  `DaySchedule` on web): one-off events from `GET /calendar` (`eventListsOn`, multi-day
  ones on every day) as `EventListCard`s, then recurring occurrences. Tap opens the
  event; long-press (mobile) archives or deletes it.
- **When it's over** (past `endsAt`, or dated before today with no end) `GET /lists`
  archives it, with the lists inside it (`archiveFinishedEvents`). It leaves the Lists
  tab but stays in the **calendar** and in **Archive** (mobile: More → Archive; web:
  profile menu → Archive, `/archive`), where you can open or delete it. Past events
  can't be restored (they'd be archived again); other archived lists can.

## Build-up

Some events are a goal with practice before it: a marathon, a concert, exams, a
weight-loss date. Their build-up is ordinary **recurring tasks on the event list**
(`Task.recurrence`), so they flow through planning like any other recurring task:
suggested, planned, completed. Once the event is over (past `endsAt`, or dated before
today with no end), its tasks are no longer suggested (`finishedEventFilter` in
`planSuggestionController`).

## Not yet

- Push reminders for invitations go through the existing notification pipeline;
  there's no reminder for people who haven't replied.
- Recurring *events* (scheduled sessions) can't be attached to an event list from
  mobile; build-up uses recurring tasks instead.
