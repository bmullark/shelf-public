# Recurring Events

> Time-slotted things that repeat — a piano lesson every Wednesday at 11:00, a
> fortnightly physio appointment, a daily 09:00 deep-work block — plus the tasks
> that belong to them (practice before the lesson, exercises between physio visits).

## Concept

Recurring events sit alongside the flexible planning loop (see
[planning → Flexible planning philosophy](planning.md#flexible-planning-philosophy)):
most work is decided on the day, but some slots are fixed. Those fixed slots should
**show up automatically** in the weekly and daily plans, be **cancellable / movable
for one week**, and pull their **related tasks** into view as they approach.

The modelling is generic — nothing is piano-specific:

```
List: Piano (hobby)                        ← the hobby / project / learning list
├─ 📅 Piano lesson   [event · Wed 11:00 · 1 h · weekly]   ← Task with eventSchedule
├─ Practice scales   (linkedEvent → Piano lesson)         ← regular Tasks, linked
└─ Practice piece    (linkedEvent → Piano lesson)
```

- **The event is a Task with `eventSchedule`.** It lives on whatever List gives it
  context (a hobby, a learning list, a project). No new collection, and it inherits
  Task sharing / access rules (owner, assignees, list members).
- **Related work links via `Task.linkedEvent`.** Any non-event task can point at any
  event the user can see. It is a *link*, not containment: practice tasks keep their
  own recurrence, effort, completions and list.
- **Occurrences are computed, never stored.** `backend/src/utils/eventOccurrences.js`
  expands a series for a window on read. One-week overrides live in
  `eventSchedule.exceptions`, keyed by the occurrence's *original* local date.

This is distinct from — and complementary to — **dated Lists** (a one-off `event`
List like a wedding, see [Calendar, Events & Projects](../future/calendar-events.md)):
a dated List is a single moment with a run-up checklist; a recurring event is a
repeating slot with ongoing prep.

## Data model

See [data models → Task](../architecture/data-models.md#task) for the field table.

- `eventSchedule`: `daysOfWeek` (JS, 0 = Sunday), `intervalWeeks` (1–4, anchored on
  the Monday of `startDate`'s week), `startTime` `HH:mm`, `durationMinutes`,
  `timezone` (IANA), `startDate` / `endDate` (`YYYY-MM-DD`), `location`,
  `exceptions[]`.
- `linkedEvent`: ObjectId → Task.

**Time zones.** `startTime` is wall-clock time in `timezone` (the creating device's
zone), so 11:00 stays 11:00 across DST. Occurrence `start` / `end` are returned as
UTC ISO; clients render them in local time. Move targets (`newDate`) are dates in the
event's timezone — identical to the viewer's in the normal single-zone case
(user in Amsterdam, server in Nuremberg).

## API

`/api/events/*` — see [API reference → Events](../architecture/api-reference.md#events).
Occurrences also appear in `GET /calendar` (`occurrences`) and drive `eventPrep` on
`GET /daily-plan/suggestions`. Deleting an event uses `PATCH /tasks/:id/archive`.

Backend layout: pure maths in `utils/eventOccurrences.js` (expansion, DST-safe
zone conversion, exceptions), payload validation in `utils/eventSchedule.js`, DB
composition in `utils/eventService.js` (`buildOccurrences`, `eventPrepForTasks`),
HTTP in `controllers/eventController.js` + `routes/events.js`.

## Planning integration

| Surface | What it shows |
|---|---|
| Today (mobile `HomeScreen`) | The day's occurrences are rows at the top of **Today's plan** (`DayScheduleList`): time badge, list colour rail, location, "Prep N× · M linked". Tapping one opens the event *for that occurrence*. |
| Today (web `Home`) | The same: occurrence cards at the top of **Today's plan** (`DaySchedule title={null}`); ⋯ cancels / moves one. |
| Your week (mobile `WeekOverviewScreen`, web `/week`) | The week's schedule and prep prompts. |
| Daily plan wizard (mobile `DailyPlanWizard`, web `PlanDayWizard`) | Same schedule + prep prompts at the top. |
| Weekly wizard — mobile **Schedule** step / web "This week's schedule" | Week overview Mon → Sun. Tap / ⋯ an occurrence → **Cancel this one**, **Move this one** (day within that Mon–Sun week + time), **Restore original time**. Then "*Piano lesson is Wed at 11:00. Commit some prep this week?*" commits linked tasks to the week with no day. |
| Weekly wizard — Days step | The selected day's fixed slots (`DayEventsStrip`) above the tasks on that day. |
| Suggestions | Tasks linked to an event with an occurrence in the next 7 days rank in the urgency tier (`eventPrep`), alongside near list deadlines. Event tasks themselves are never suggested, and are filtered out of the wizards' task pickers. |
| Calendar (web + mobile) | Non-cancelled occurrences as event chips with their time; tapping opens the event. |
| List detail (web + mobile) | "Recurring events" section above the list's tasks (mobile: only when it has some); linked tasks show the event they prep for. On mobile, recurring events are added from a hobby or project list's **Edit** menu → *Add recurring event*; event lists don't offer them (an event's build-up is recurring *tasks*, see [events](events.md#build-up)). |

**Prep progress** (`prepCompletions`) counts the viewer's completions of linked
tasks between the previous non-cancelled occurrence and this one — "practised 2×
since last lesson". The prompt copy is generic ("nothing logged since last time.
Time to prep?") so it works for any kind of event.

## Editing one occurrence vs the series

Opened from an occurrence (Today → event → Edit), the route carries
`occurrence: OccurrenceRef` (`occurrenceDate`, `date`, `startTime`) through
`EventDetail` to `EventForm`: navigation params on mobile, router `state` on web
(set by `EventOccurrenceCard`). The form starts at that occurrence's time. When the
time has changed, saving asks **This event / All events** (mobile alert, web inline
`EditScopeChoice`; both `useEventSave`):

- **This event**: `PUT /events/:id/occurrences/:occurrenceDate` with `status: moved`,
  the occurrence's date and the new time. Any other field changes are still saved to
  the series, keeping the series' original time.
- **All events**: `PUT /events/:id` as normal.

If only other fields changed, or the form was opened from the list or detail screen
without an occurrence, it saves the series and doesn't ask. The decision and the
writes are shared (`needsEditScope`, `eventEditWrites`, `occurrenceEditChanges` in
`packages/shared/src/utils/eventForm.ts`), so web and mobile behave the same.

## UI building blocks

Mobile — `mobile/src/components/events/`: `EventOccurrenceCard`, `DayScheduleList`, `OccurrenceActionSheet`
(+ `MoveOccurrencePicker`, `WeekdayPills`, `TimeField`), `DayScheduleSection`,
`EventPrepSection`, `WeekScheduleOverview`, `WeeklyEventPrep`, `DayEventsStrip`,
`UpcomingOccurrencesSection`, `LinkedTasksSection` (+ `LinkTaskPickerModal`),
`useOccurrences`. Form: `components/event-form/` (`EventFormProvider` + `useEventForm`,
consumed by `EventBasicsFields` / `EventScheduleFields`, built from the shared
[form kit](../design/component-library.md#form-kit-mobile)). Screens:
`EventFormScreen` (stack `EventForm { eventId?, listId?, date?, recurring? }`) and
`EventDetailScreen` (`EventDetail { eventId }`). The form is shared with one-off events
and starts one-off; **Recurring** switches to this schedule (see
[events → creating an event](events.md#creating-an-event)). Entry points: Calendar → **+ New event** → Recurring, a hobby list's **Edit** menu → *Add event* (starts on
Recurring), a project's → *Add event* → Recurring (`ListEditMenu`).

Web — `frontend/src/components/Events/` (`EventOccurrenceCard`, `OccurrenceList`,
`OccurrenceActions`, `DaySchedule`, `EventPrepPrompts`, `WeekSchedule`, `ListEvents`)
and pages `EventForm` (`/events/new?listId=&date=&recurring=`, `/events/:id/edit`) and
`EventDetail` (`/events/:id`). Entry points: Calendar → *New event* → Recurring, a hobby
or project page's **+ Event** (`recurring=true` for hobbies).

Shared — `packages/shared/src/utils/events.ts` (formatting, grouping, prep prompt,
list partitioning) and `utils/eventForm.ts` (the form draft reducer, validation and
payload mapping used by both platforms' form providers).

## Not yet built

- **Push reminders** ("Lesson tomorrow — have you practised?") — planned, see
  [Event reminders](../future/event-reminders.md).
- Monthly / "nth weekday" patterns (only weekly-with-interval today).
- Moving an occurrence outside its own week, and editing "this and following".
- Attendance tracking (marking a lesson attended / missed).
- Linking a task from Task detail / the task form (links are managed from the
  event today).

## Related documents
- [Daily & Weekly Planning](planning.md) · [Task & List System](task-list-system.md)
- [Calendar, Events & Projects](../future/calendar-events.md)
- [Data Models](../architecture/data-models.md) · [API Reference](../architecture/api-reference.md)
