# Event Reminders (push) — Implementation Plan

> Status: **planned, not built.** The in-app half of this already shipped with
> [Recurring Events](../features/recurring-events.md): the daily / weekly planning
> wizards and the Today screen show prep prompts ("Piano lesson Wed 11:00 — nothing
> logged since last time. Time to prep?") and suggestions boost linked tasks as an
> event approaches. This doc covers the remaining **push notification** slice.

## Why, and how it fits the reminder philosophy

[Planning → Flexible planning philosophy](../features/planning.md#flexible-planning-philosophy)
says *the planning surface is the reminder* — we don't nag about per-task deadlines.
Event reminders are a deliberate, narrow carve-out (like
[Task Reminders](task-reminders.md)):

- They are about a **fixed, time-slotted commitment the user chose to make** (a lesson,
  an appointment), not about a task's due date.
- They are **opt-in per event** and default to off, except for events that have linked
  prep tasks, where "have you prepped?" is the whole point.
- The copy nudges back *into* the planning loop (open the daily wizard / the event),
  rather than demanding a specific action.

## Reminder kinds

| Kind | When | Copy (generic, not piano-specific) | Tap opens |
|---|---|---|---|
| `event_prep` | N hours before an occurrence that has linked tasks (default: the evening before, 19:00 local) | "Piano lesson tomorrow 11:00 — practised 1× since last time. Fit some in?" (`prepPromptText` already produces this) | `DailyPlanWizard` for today, prep prompts at top |
| `event_upcoming` | Lead time before start (e.g. 30 / 60 min) | "Physio in 1 h (Studio Oost)" | `EventDetail` |
| Weekly digest (extends the existing Sunday `weekly_plan_reminder`) | Sun 20:00 | "This week: Piano Wed 11:00, Physio Fri 09:00 — 2 have prep tasks" | Weekly wizard → Schedule step |

Cancelled occurrences never notify; moved ones notify at their new time.

## Design

**Config lives on the event** (`Task.eventSchedule.reminders`), since lead time is a
property of the slot, not the day plan:

```js
reminders: [{
  kind: { type: String, enum: ['event_prep', 'event_upcoming'] },
  leadMinutes: Number,           // before occurrence start (event_upcoming)
  atLocalTime: String,           // 'HH:mm' the day before (event_prep)
  enabled: { type: Boolean, default: true },
}]
```

**Send-once dedup.** Occurrences aren't stored, so keep a small `EventReminderLog`
collection `{ event, occurrenceDate, kind, user, sentAt }` with a unique index on
`(event, occurrenceDate, kind, user)`. The sender upserts before sending, so a retried
cron run can't double-send.

**Sender.** A new `backend/src/scripts/sendEventReminders.js`, run every 5–15 minutes
by PM2 cron (alongside `sendScheduledNotifications.js`):
1. `findUserEvents`-style query for events with enabled reminders.
2. `expandOccurrences(event, now, now + maxLead)` (pure, already DST-safe; times are
   absolute UTC, so the server's timezone doesn't matter — avoiding the pitfall in
   [daily-reminders-setup](../guides/daily-reminders-setup.md)).
3. For each due (occurrence, reminder) not in the log: compute the copy (reuse the
   shared `prepPromptText` logic, or a backend twin), send through
   `notificationService` (respecting user preferences), write the log row.

**Preferences.** Add `eventReminder: { inApp, push }` to
`User.notificationPreferences` + `prefMap` in `notificationService.js` + the shared
`NotificationPreferences` type, and a toggle in `NotificationSettingsScreen`.

**Notification type.** Add `event_prep` / `event_upcoming` to the `Notification.type`
enum and `NotificationType`; deep-link handling in the mobile notification router
(`EventDetail { eventId }` / daily wizard).

**UI.** A "Reminders" block on the event form (mobile `EventScheduleFields`, web
`EventScheduleFields`): *Remind me to prep the evening before* (on by default when
the event has linked tasks) and *Heads-up before it starts* (off / 30 / 60 min).

## Checklist (CLAUDE.md new-endpoint rule)
model (`eventSchedule.reminders`, `EventReminderLog`) → shared types → controller
(validation in `utils/eventSchedule.js`) → route (existing `PUT /events/:id`) → RTK
(no new hook needed) → sender script + cron → `api-reference.md`,
`notifications.md`, `recurring-events.md`.

## Open questions
- Should prep reminders consider whether a linked task is already on today's plan
  (skip the push if so)? Probably yes — it keeps "the plan is the reminder" intact.
- Quiet hours / per-user default prep time vs per-event.

## Related documents
- [Recurring Events](../features/recurring-events.md) · [Push Notifications](../features/notifications.md)
- [Task Reminders](task-reminders.md) · [Daily reminders setup](../guides/daily-reminders-setup.md)
