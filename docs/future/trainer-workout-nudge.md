# Coach "time to train" nudge

> Status: **planned.** Follow-up to the Today training card changes (Dec 2026).

## Why

Since Dec 2026 the Today card only shows a **new, unstarted** coach programme
(see [Trainer portal](../features/trainer-portal.md)). Before that it repeated what was
already on a planned day: once a session is on today's plan the card now hides and
the plan item carries **Start session** (see
[Trainer portal](../features/trainer-portal.md)). What's missing is the reason a coach
would want that card in front of a client: a nudge **from the coach**, at a moment
the coach picks ("Session B today? You've missed two this week").

## What

A coach sends a nudge for a client's next (or a chosen) session. The client gets
an in-app notification, plus a push if enabled, that opens straight into the session with
**Start session**.

- **Web, client page** (`/clients/:id`): a "Nudge" action beside the programme,
  with an optional one-line message and a session picker that defaults to the next
  session in rotation (`pickNextSession` logic, shared).
- **Mobile, client side**: the notification renders as the training card
  (`TrainingHeader` + **Start session** / **Add to today**) in the notifications
  list, and as a dismissible card at the top of Today until the session is
  started, planned or dismissed.
- **Rate limit**: one nudge per client per day, so it stays a coach's personal
  touch, not spam.

## Shape

| Layer | Change |
|---|---|
| Model | `Notification.type` += `workout_nudge`; `data: { listId, workoutDayId, trainerId, message? }` |
| Shared type | `WorkoutNudgeRequest { workoutDayId?: string; message?: string }` |
| Controller | `trainerController.nudgeClient`: checks an active `TrainerClient`, the client owns or can see the copy, the rate limit; creates the notification, sends a push via the existing push service |
| Route | `POST /trainer/clients/:id/nudge` (coach only) |
| RTK | `useNudgeClientMutation` |
| Web | Nudge button + modal on the client page |
| Mobile | `NotificationItem` case for `workout_nudge` → `TrainingPromptCard`; Today shows the latest unread nudge above the plan |
| Docs | `api-reference.md`, `notifications.md`, `trainer-portal.md` |

## Tests

- Controller: non-coach → 403; inactive client → 404; second nudge same day → 429.
- Pure helper for "latest actionable nudge" (unread, session not started or planned today).

## Related

- [Trainer portal](../features/trainer-portal.md)
- [Notifications](../features/notifications.md)
- [Workout session resume](workout-session-resume.md): a nudge should resume an in-progress session, not start a new one.
