# Daily Reminders — Setup Guide

How to wire up daily reminders end-to-end so a household chore created in the mobile wizard turns into an actual notification on a user's phone.

This guide complements the broader [Push Notifications](../features/notifications.md) reference. That doc describes *what exists*; this one describes *what to do, in order*.

---

## Pieces involved

| Layer | Component | Status |
|---|---|---|
| Mobile | `HouseholdWizardScreen` — generates recurring chore tasks | ✅ shipped |
| Mobile | Expo push token registration on login | ✅ shipped — `mobile/src/utils/pushNotifications.ts`, called from `LoginScreen` + `SignupScreen` |
| Mobile | Notification preferences UI | ✅ shipped — `NotificationSettingsScreen.tsx` |
| Mobile | Foreground push handler | ✅ shipped — `App.tsx` (`Notifications.setNotificationHandler`) |
| Mobile | Tap-to-deep-link | ✅ shipped — `AppNavigator.tsx` (`addNotificationResponseReceivedListener`) |
| Backend | `User.notificationPreferences` schema | ✅ shipped |
| Backend | `POST /api/notifications/push-token` | ✅ shipped |
| Backend | `PUT /api/notifications/preferences` | ✅ shipped |
| Backend | `notificationService.sendPushNotification` | ✅ shipped — Expo server SDK live |
| Cron | `sendScheduledNotifications.js` | ✅ shipped, runs hourly via PM2 `ecosystem.config.js` |

The full plan-reminder loop is live in production. Sections 1–4 below document where each piece lives so you can debug or extend it.

---

## 1. Backend: Expo push delivery

Real Expo pushes are sent from `backend/src/utils/notificationService.js`:

- The `expo-server-sdk` package is already installed and imported at the top of the file.
- `sendPushNotification(pushTokens, title, message, data)` builds messages, chunks them via `expo.chunkPushNotifications`, and calls `expo.sendPushNotificationsAsync` — returning the ticket array.
- Per-channel routing (in-app / push / email) is handled by `getUserNotificationPreferences(user, type)` higher in the same file, which reads `User.notificationPreferences`.

If `EXPO_ACCESS_TOKEN` is set in `backend/.env`, the SDK uses it for enhanced security; without it, push still works on public Expo projects but cannot be centrally revoked. Tokens come from <https://expo.dev/> → Access Tokens.

To test push delivery against a real device, log in on a physical phone (Expo Go can't receive push — must be a dev build or TestFlight), confirm the user's `pushTokens` array now contains an `ExponentPushToken[…]`, then call `sendDailyPlanReminder(userId, 'morning')` from a backend REPL.

---

## 2. Cron: schedule the dispatcher

`sendScheduledNotifications.js` is hour-bucketed: it checks `currentHour` and only sends to users whose preference matches that slot. So it must run **every hour, on the hour**.

### Option A — system cron (production server)
```cron
0 * * * * cd /var/www/indy-kitty/backend && /usr/bin/node src/scripts/sendScheduledNotifications.js >> /var/log/shelf-notifications.log 2>&1
```

### Option B — PM2 cron_restart (recommended; same process tree as the API)
```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    { name: 'shelf-api', script: 'src/index.js' },
    {
      name: 'shelf-notifications',
      script: 'src/scripts/sendScheduledNotifications.js',
      cwd: '/var/www/indy-kitty/backend',
      cron_restart: '0 * * * *',
      autorestart: false,
      watch: false,
    },
  ],
};
```

The script exits after running, so `autorestart: false` is mandatory — otherwise PM2 will respawn it in a tight loop.

### Time-zone note
The script reads `new Date().getHours()` against the **server's local time**. If you deploy in UTC and want users on Europe/Dublin to get a 7 AM reminder at *their* 7 AM, you have two choices:
- Set the server's timezone to match your primary user base (`timedatectl set-timezone Europe/Dublin`), or
- Extend the script to compare each user's `timezone` field to the current hour. The schema does not yet store this; it would need adding to `User.notificationPreferences`.

For a single-region launch, option 1 is fine. Add per-user timezones before launching cross-region.

---

## 3. Mobile: device push token registration

Lives in `mobile/src/utils/pushNotifications.ts` and is invoked from `LoginScreen.tsx` and `SignupScreen.tsx` after a successful auth call. The helper:

1. Skips simulators (`Device.isDevice` check).
2. On Android, creates the `default` notification channel.
3. Requests permission (idempotent — Expo only prompts the user the first time).
4. Calls `Notifications.getExpoPushTokenAsync()` and POSTs the token via `useRegisterPushTokenMutation`.

Failures are swallowed (`.catch(() => {})`) so a denied permission doesn't block login. If you need to re-prompt after a user revokes permission and re-grants it, currently the user has to log out and log back in — see [Known gaps](#known-gaps) below.

The required Expo modules (`expo-notifications`, `expo-device`) are already in `mobile/package.json`.

---

## 4. Mobile: notification preferences UI

`mobile/src/screens/NotificationSettingsScreen.tsx` reads via `useGetNotificationPreferencesQuery` and writes via `useUpdateNotificationPreferencesMutation`. It surfaces:

| Setting | Field |
|---|---|
| Daily plan reminder enabled | `dailyPlanReminder.enabled` |
| Daily reminder time | `dailyPlanReminder.time` — `morning` (7 AM) or `evening` (8 PM) |
| Weekly plan reminder | `weeklyPlanReminder.enabled` + `time` |
| Weekend plan reminder | `weekendPlanReminder.enabled` |

The reminder *time* options are constrained by the cron's hour buckets — adding a new slot means editing both `sendScheduledNotifications.js` and the `User` schema's `enum`.

---

## 5. How a household chore becomes a reminder

This is the path a chore takes from the wizard to a phone:

1. **Wizard creates tasks.** `HouseholdWizardScreen` calls `useCreateFromTemplateMutation`, which expands the household-chores template into individual `Task` documents — one per selected room/task pair, each with `recurrence` (e.g. `daily`, `weekly`).

2. **Daily plan auto-population.** When a user opens "Today" on mobile or web, the daily plan auto-populates from tasks whose recurrence matches today (see `docs/features/planning.md`). Recurring household chores land in `DailyPlan.items` automatically.

3. **Cron fires the reminder.** At each user's chosen time, `sendDailyPlanReminder` builds a body like *"You have 4 chores planned for today"* and calls `sendPushNotification`. The body is generated from the daily plan's item count, not from individual task titles.

4. **Tap to deep-link.** The push payload includes `{ type: 'plan_reminder' }`. The mobile app's `Notifications.addNotificationResponseReceivedListener` should route this to the Home screen / today view. (Deep linking is also currently a TODO — without it, tapping the push just opens the app to its last screen.)

A chore does **not** trigger its own push when its `recurrence` rolls over. Reminders are batched per-user, per-day. If you want a per-task `task_due` push (e.g. for non-recurring deadline tasks), that path goes through a different flow — see [notifications.md → Trigger types](../features/notifications.md#trigger-types).

---

## Smoke test (after the above is wired)

1. Log in on a physical device, accept the push permission prompt.
2. `db.users.findOne({ email: 'you@…' })` — confirm `pushTokens` contains an `ExponentPushToken[…]` entry.
3. Set `notificationPreferences.dailyPlanReminder.time = 'morning'` for that user.
4. Run the cron script manually with the system clock set to 7 AM (or just call `sendDailyPlanReminder(userId, 'morning')` from a Node REPL) and confirm a push arrives.
5. Run the household wizard, complete it, open Today — the recurring chores should appear in the daily plan.

If step 4 logs anything that looks like a placeholder rather than an Expo ticket response, double-check that `expo-server-sdk` is actually being required and that `EXPO_ACCESS_TOKEN` (if your project requires one) is set in `backend/.env`.

---

## Known gaps

- **Token refresh:** `registerForPush` is only called on Login / Signup. Users who open the app already authenticated do not re-register, so a revoked-and-re-granted permission, or a rotated Expo token, won't be picked up until next login.
- **No per-task `task_due` push.** Although `task_due` appears in the notification trigger-type list in [notifications.md](../features/notifications.md#trigger-types), it is intentionally not wired — task urgency is surfaced through the planning loop (daily/weekly plan suggestions, rollover review) rather than push nags. See the project memory on the planning concept.

---

## Related Documents
- [Push Notifications reference](../features/notifications.md)
- [Daily & Weekly Planning](../features/planning.md)
- [Template Bank](../features/templates.md) — list templates including `household-chores`
- [Server Setup — PM2 cron](../deployment/server-setup.md)
