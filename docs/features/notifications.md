# Push Notifications

## Overview

Shelf supports push notifications for task reminders, assignment alerts, and workout prompts. Notifications are delivered via Expo's push notification service on mobile.

---

## Models

### Notification

**File:** `backend/src/models/Notification.js`

| Field | Notes |
|---|---|
| `user` | Recipient (ObjectId → User) |
| `type` | Notification type string |
| `title` | Notification title |
| `body` | Notification body text |
| `data` | Arbitrary payload (e.g. `{ taskId, listId }`) |
| `read` | Boolean, default false |
| `sentAt` | When the push was dispatched |
| `createdAt` | Document creation timestamp |

---

## Trigger Types

| Type | When | Status |
|---|---|---|
| `task_assigned` | A task is assigned to a user | ✅ wired |
| `task_completed` | A shared task was completed by another member | ✅ wired |
| `daily_plan_reminder` / `weekly_plan_reminder` / `weekend_plan_reminder` | Cron-scheduled prompt to plan the day / week / weekend | ✅ wired |
| `list_activity_digest` | Activity on a shared list (digested in 15-min windows) | ✅ wired |
| `group_invitation` / `group_added` / `list_shared` / `contact_invitation` | Invitation flows requiring accept/decline | ✅ wired |
| `programme_assigned` | A trainer assigned the user a programme (`data.listId`, `data.trainerId`). Uses the `listShared` preference. | ✅ wired |
| `trainer_invitation` | A trainer invited the user to be coached (`data.token`, `data.trainerId`; `actionType: 'view_invitation'`). Uses the `contactInvitation` preference. | ✅ wired |
| `circle_invitation` | Someone shared their day, week or a list with you (`data.followId`, `data.ownerId`; `actionType: 'view_circle'`). Accepting or declining in Circle clears it. Preference `circleInvitation`. | ✅ wired |
| `cheer_received` | Cheers on your day or items, digested: one unread notification per hour, "Sam and 2 others cheered your day" (`data.names`). Preference `cheerReceived`, push **off** by default. | ✅ wired |
| `plan_note_received` / `nudge_received` | A note on your day / a nudge from your circle. Preferences `planNoteReceived` / `nudgeReceived`. Inside the recipient's circle quiet hours they arrive in-app only (`createNotification({ quiet: true })`). See [Circle](circle.md). | ✅ wired |
| `circle_celebration` | Someone you follow finished their day, met a weekly intention or finished a shared list, and opted in to celebrate (`data.momentId`, `data.ownerId`; `actionType: 'view_circle'`). Muted follows and people who switched celebrations off aren't told. Preference `circleCelebration`, push **off** by default. | ✅ wired |
| `circle_recap` | The private Sunday recap at 20:00 (`scripts/sendScheduledNotifications.js` → `utils/circleRecap.js`): cheers received and given, notes and nudges, moments. Only for people with circle activity that week who haven't switched `circlePreferences.weeklyRecap` off. Preference `circleRecap`, push **off** by default. | ✅ wired |
| `task_due` | Task deadline approaching | ❌ **not wired by design** — task urgency surfaces via the daily/weekly planning loop (suggestions + rollover review), not via per-task pushes. See [daily-reminders-setup → Known gaps](../guides/daily-reminders-setup.md#known-gaps). |
| `workout_reminder` | Scheduled workout reminder | ❌ not wired |

---

## Backend Components

**`backend/src/utils/notificationService.js`**
Core service — wraps Expo push API, handles token lookup, fires notifications.

**`backend/src/routes/notifications.js`**
REST routes for reading and managing notifications.

**`backend/src/controllers/notificationController.js`**
Controller logic: list, mark read, mark all read, delete.

**`backend/src/scripts/sendScheduledNotifications.js`**
Cron-compatible script for sending scheduled reminders (task due dates, workout reminders). Intended to be run via PM2 cron or a system cron job.

---

## API

```
GET    /api/notifications              — paginated list for current user
PATCH  /api/notifications/:id/read    — mark single notification read
PATCH  /api/notifications/read-all   — mark all read
DELETE /api/notifications/:id
```

---

## Push Token Registration

Expo push tokens must be registered per device. On mobile app launch, after login, the app should call:

```typescript
import * as Notifications from 'expo-notifications';

const token = await Notifications.getExpoPushTokenAsync();
// POST to /api/users/me with { expoPushToken: token.data }
```

The User model stores push tokens. The notification service uses these to deliver pushes.

---

## Scheduling Notifications

The `sendScheduledNotifications.js` script should run on a server cron, e.g.:

```bash
# Run at 8am daily
0 8 * * * node /var/www/indy-kitty/backend/src/scripts/sendScheduledNotifications.js
```

Or via PM2:
```javascript
// ecosystem.config.js
{
  name: 'notification-cron',
  script: 'src/scripts/sendScheduledNotifications.js',
  cron_restart: '0 8 * * *',
  watch: false,
  autorestart: false,
}
```

---

## Mobile Screen

`mobile/src/screens/NotificationsScreen.tsx` — lists unread and recent notifications, tap to navigate to the related task or list.

---

## Web bell

The sidebar's top row has a bell (`frontend/src/components/Notifications/`) with the unread
count (`GET /notifications/unread-count`, polled every minute). It opens a panel of the latest 30
notifications: clicking one marks it read and opens its page (`notificationLink()`: task → `/tasks/:id`,
list → `/lists/:id`, daily plan → `/home`, weekly/weekend plan → `/week`; invitation links have no
web page yet). Pending invitations get Accept / Decline in place, and *Mark all read* clears the count.

Accept / decline and `formatNotificationTime` live in `packages/shared/src/utils/notifications.ts`, used
by web and mobile: `useNotificationActions(ui)` takes the client's own confirm and error dialogs.

## Deep-link routing on tap

When a push or in-app notification is tapped, the app routes by `type`:

| Type | Destination |
|---|---|
| `daily_plan_reminder` | `TodayTab` with `{ openPlanWizard: true, planDate }`. `planDate` comes from `data.targetDate` (set at send time) and falls back to `data.reminderTime` (morning → today, evening → tomorrow). HomeScreen reads the params, sets `currentDate`, opens `DailyPlanWizard`, then clears the params. |
| `weekly_plan_reminder` / `weekend_plan_reminder` | `TodayTab` with `{ openWeeklyWizard: true, weekStartDate }`. `weekStartDate` comes from `data.targetWeekStartDate` (set at send time via `computeTargetWeekStart`) and falls back to `weekStartForReminder(type, reminderTime)` (`mobile/src/utils/week.ts`). Weeks run **Monday → Sunday**, so `sunday_evening` targets the **upcoming** week while `monday_morning` / weekend target the **current** week. HomeScreen opens `WeeklyPlanWizard` for that week, then clears the params. |
| `task_assigned` / `task_completed` / `task_status_changed` | `TaskDetail` for `data.taskId` |
| `list_shared` / `list_activity_digest` | `ListDetail` for `data.listId` |
| `programme_assigned` | `WorkoutPhase` for `data.listId` (also from the in-app list via `actionType: 'view_list'`) |
| `trainer_invitation` | `InviteAccept` for `data.token` (in-app via `actionType: 'view_invitation'`) |
| `contact_invitation` | `Contacts` |
| `circle_invitation` / `circle_celebration` / `circle_recap` | `Circle` (in-app via `actionType: 'view_circle'`) |
| `cheer_received` / `plan_note_received` / `nudge_received` | `TodayTab`, where they show |
| anything else | `Notifications` |

The push handler lives in `mobile/src/navigation/AppNavigator.tsx` (`addNotificationResponseReceivedListener`). The in-app tap target is the pure `notificationTarget()` in `mobile/src/utils/notificationRoute.ts` (unit-tested), used by `NotificationsScreen`. Keep them in sync. `createNotification` adds `type` to every push payload (`{ ...data, type }`), which the push handler routes on. Before 2026-12-01 it was missing, so type-routed push taps did nothing.

---

## Related Documents

- [API Reference — Notifications](../architecture/api-reference.md#notifications)
- [Server Setup — PM2 cron](../deployment/server-setup.md)
