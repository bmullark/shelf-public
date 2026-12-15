# Task Reminders — Implementation Plan

> Status: planned, not yet implemented.

This feature lets a user attach a one-shot reminder to a task on their daily plan ("remind me to do this at 2pm today"). Note: this deliberately departs from the existing rule in [notifications.md](../features/notifications.md) that "the planning loop is the reminder — no per-task pushes". The carve-out: that rule rejects system-driven deadline *nags*; this feature is a user-opted-in *execution-time* reminder. The notifications doc should be updated to reflect that distinction when this ships.

---

## 1. Design decisions

**Where the reminder lives.** On `DailyPlanItem`, not on `Task`. Reasoning:
- A reminder is bound to *"I'm doing this today at 2pm"*, not to the task itself.
- The same task on a different day's plan would have an unrelated time (or none).
- Removing/completing the plan item naturally clears the reminder.

**How time is stored.** Store `scheduledFor` as an absolute `Date` (UTC epoch) computed by the client when the user picks a wall-clock time. This sidesteps the server-timezone problem the existing hourly cron has (`docs/guides/daily-reminders-setup.md` §2 "Time-zone note"). Also keep `timeOfDay: "HH:mm"` for display so we can re-render the chip without a tz round-trip.

**Delivery.**
- **Server-driven push** is the source of truth: a new minute-resolution cron job scans for `reminder.status='pending'` items where `scheduledFor <= now`, sends an Expo push, marks `sent`.
- **Optional local-schedule mirror** on the mobile client via `expo-notifications.scheduleNotificationAsync` so reminders fire on time even if the device is offline. The client cancels/re-creates its local schedule on every plan-item mutation. (Phase 2 — not required for v1.)

**One reminder per plan item, v1.** No repeats, no multi-reminder. Future: array of reminders.

---

## 2. Backend

### 2.1 Schema — `backend/src/models/DailyPlan.js`
Add a `reminder` subdoc to `dailyPlanItemSchema`:
```js
reminder: {
  scheduledFor: { type: Date, index: true },   // absolute UTC instant
  timeOfDay: String,                            // "HH:mm" in user's tz, for display
  timezone: String,                             // IANA name, e.g. "Europe/Amsterdam"
  status: { type: String, enum: ['pending','sent','cancelled'], default: 'pending' },
  sentAt: Date,
}
```
Add a sparse index on `items.reminder.scheduledFor` + `items.reminder.status` to keep the cron scan O(due-now), not O(all-plans).

Add two instance methods:
- `setItemReminder(taskId, { scheduledFor, timeOfDay, timezone })` — sets/replaces; resets `status` to `pending`, clears `sentAt`.
- `clearItemReminder(taskId)` — sets `status: 'cancelled'`.

Migration: none needed — additive, optional fields. Existing plans keep working.

### 2.2 Notification type
- `backend/src/models/Notification.js`: add `'task_reminder'` to the `type` enum. `actionType: 'view_task'` is already present.
- `packages/shared/src/types.ts`: add `'task_reminder'` to `NotificationType`.

### 2.3 Notification preference
- `backend/src/models/User.js` `notificationPreferences`: add
  ```js
  taskReminder: {
    inApp:  { type: Boolean, default: true },
    push:   { type: Boolean, default: true },
  }
  ```
- `backend/src/utils/notificationService.js` `prefMap`: add `task_reminder: 'taskReminder'`.
- Mirror in `packages/shared/src/types.ts` `NotificationPreferences`.

### 2.4 Service helper
`backend/src/utils/notificationService.js`:
```js
async function sendTaskReminderNotification(userId, task) {
  return createNotification({
    recipientId: userId,
    type: 'task_reminder',
    title: 'Time to: ' + task.title,
    message: task.list?.name ? `From ${task.list.name}` : 'Tap to open',
    data: { taskId: task._id.toString(), listId: task.list?._id?.toString() },
    actionType: 'view_task',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });
}
```
Export it; add to the `module.exports` block.

### 2.5 Controller + routes — `backend/src/controllers/dailyPlanController.js` + `routes/dailyPlan.js`
Two new endpoints (follows the hard rule: model → shared type → controller → route → RTK hook → docs):

```
PUT    /api/daily-plan/items/:taskId/reminder
DELETE /api/daily-plan/items/:taskId/reminder
```
`PUT` body: `{ scheduledFor: ISO8601, timeOfDay: "HH:mm", timezone: "Europe/Amsterdam", date?: "YYYY-MM-DD" }`. Validate:
- `scheduledFor` is in the future (reject past — keeps the cron query simple).
- The plan item exists for that user/date.
- User owns or is an assignee of the task.

Return the same `{ plan }` shape as the rest of the plan endpoints so RTK cache invalidation re-renders the card.

### 2.6 The dispatcher cron — `backend/src/scripts/sendDueTaskReminders.js` (new)
A small, focused, every-minute script. Pseudo:
```js
const now = new Date();
const dailyPlans = await DailyPlan.find({
  'items.reminder.status': 'pending',
  'items.reminder.scheduledFor': { $lte: now },
}).populate('items.task', 'title list');

for (const plan of dailyPlans) {
  for (const item of plan.items) {
    const r = item.reminder;
    if (!r || r.status !== 'pending' || r.scheduledFor > now) continue;
    if (['completed','skipped'].includes(item.status)) {
      r.status = 'cancelled';      // task already done; skip
      continue;
    }
    try {
      await sendTaskReminderNotification(plan.user, item.task);
      r.status = 'sent';
      r.sentAt = new Date();
    } catch (e) {
      console.error('reminder failed', plan._id, item._id, e);
      // leave pending so next tick retries; add an attempt counter if this becomes flaky
    }
  }
  plan.markModified('items');
  await plan.save();
}
```
The status flip (`pending → sent`) is the de-dup guarantee.

### 2.7 Existing hooks that cascade
- `removeTask` (already in `DailyPlan.js`) — when an item is removed, the reminder subdoc goes with it. No action needed.
- `updateItemStatus` — if `completed` or `skipped`, set `reminder.status = 'cancelled'` so the cron doesn't fire late. Add this guard inside `updateItemStatus`.
- `addTaskToPlan` — leave as-is; reminder is set in a separate call.

---

## 3. Shared package

- `packages/shared/src/types.ts`:
  - Extend `DailyPlanItem` with optional `reminder?: { scheduledFor: string; timeOfDay: string; timezone: string; status: 'pending'|'sent'|'cancelled'; sentAt?: string }`.
  - Add `'task_reminder'` to `NotificationType`.
  - Add `taskReminder: NotifChannel` to `NotificationPreferences`.
- `packages/shared/src/api.ts`: add two mutations next to the other daily-plan ones, both invalidating `['DailyPlan']`:
  - `setPlanItemReminder` → `PUT /daily-plan/items/:taskId/reminder`
  - `clearPlanItemReminder` → `DELETE /daily-plan/items/:taskId/reminder`
  Export the generated hooks alongside the existing daily-plan hooks.

---

## 4. Mobile UI

### 4.1 Reminder chip on the plan card — `mobile/src/components/PlanItemCard.tsx`
- When `planItem.reminder?.status === 'pending'`, render a small `Bell` icon + the `timeOfDay` next to the task type icon.
- When `status === 'sent'`, dim it (50% opacity) so the user knows it already fired.
- Tap the chip → opens the picker sheet (below). If no reminder yet, surface "+ remind" in the card's overflow menu / detail modal.

### 4.2 New component — `mobile/src/components/ReminderPickerSheet.tsx`
A bottom sheet (matches the existing `AddToShelfSheet` style). Contents:
- Native `DateTimePicker` (mode: `time`) — preselected to current value if set, otherwise next round 30 min from now.
- Quick chips: "In 1 h", "At 12:00", "At 17:00", "At 20:00".
- Primary button: **Set reminder** → calls `setPlanItemReminder` with `{ taskId, scheduledFor: ISO, timeOfDay, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, date }`.
- Secondary button (when one exists): **Remove reminder** → `clearPlanItemReminder`.

Time zone handling: compute `scheduledFor` on the client from `(currentDate + timeOfDay)` interpreted in the device's tz, converted to UTC ISO. That way the server stores an absolute instant; daylight-saving and tz changes are the client's problem at write time only.

### 4.3 Add path — `mobile/src/components/AddToShelfSheet.tsx`
After a successful add, optionally chain into `ReminderPickerSheet` if the user tapped an "Add + remind" variant. Keeps the simple add path single-tap; reminder is opt-in.

### 4.4 Notification deep link — `mobile/src/navigation/AppNavigator.tsx`
The existing `Notifications.addNotificationResponseReceivedListener` routes notifications with `data.taskId` to the task detail. `task_reminder` carries `taskId`, so this Just Works — verify no enum guards block it.

### 4.5 Settings — `mobile/src/screens/NotificationSettingsScreen.tsx`
Add a "Task reminders" toggle row, bound to the new `taskReminder` preference. Copy: "Reminders you set on individual tasks. Different from daily plan reminders."

### 4.6 Optional — local-notification mirror (Phase 2, not blocking)
`mobile/src/utils/pushNotifications.ts`: helpers `scheduleLocalReminder(planItemId, when, title, body)` and `cancelLocalReminder(planItemId)`. Call from the reminder mutations' `onQueryStarted` so the local copy stays in sync. Skip for v1 if the minute cron is reliable enough.

---

## 5. Server deployment

The existing cron is **hourly**; this one needs to be **every minute**. Two things to change on the production server:

### 5.1 PM2 — extend `ecosystem.config.js`
```js
{
  name: 'shelf-task-reminders',
  script: 'src/scripts/sendDueTaskReminders.js',
  cwd: '/var/www/indy-kitty/backend',
  cron_restart: '* * * * *',
  autorestart: false,
  watch: false,
}
```
Then on the server:
```bash
cd /var/www/indy-kitty/backend
pm2 reload ecosystem.config.js
pm2 save
```
`autorestart: false` is mandatory (same reasoning as the existing hourly cron — the script exits and PM2 would otherwise respawn it in a tight loop).

### 5.2 Logs
```bash
pm2 logs shelf-task-reminders --lines 200
```
If you prefer system cron instead of PM2 for this one:
```cron
* * * * * cd /var/www/indy-kitty/backend && /usr/bin/node src/scripts/sendDueTaskReminders.js >> /var/log/shelf-task-reminders.log 2>&1
```

### 5.3 DB index
Run once against prod Mongo (the schema-level `index: true` only takes effect on cold starts of fresh collections; existing collections need an explicit `ensureIndexes`):
```bash
node -e "require('./src/models/DailyPlan').ensureIndexes().then(()=>process.exit())"
```

### 5.4 No env vars to add; reuses existing `EXPO_ACCESS_TOKEN`.

### 5.5 Rollout
1. Merge backend + shared package changes; deploy API.
2. Run the index build.
3. Add the PM2 entry; `pm2 reload`.
4. Smoke test: set a reminder for "in 90 seconds" on a real device, confirm push fires within ~60s of the target and the `Notification` record exists.
5. Ship mobile build.

---

## 6. Docs to update on ship (per CLAUDE.md hard rules)

- `docs/architecture/api-reference.md` — add the two new endpoints under Daily Plan.
- `docs/features/notifications.md` — add `task_reminder` row to the Trigger Types table (`✅ wired`), and **rewrite** the "task_due not wired by design" note to clarify the distinction: deadline-urgency nags remain out; user-set execution reminders are in.
- `docs/features/planning.md` — short subsection under Daily Plan describing the reminder field on plan items.
- `docs/guides/daily-reminders-setup.md` — new section "Per-task reminders" with the minute cron setup. Update the "Known gaps" item that currently calls out the lack of `task_due` push.

---

## 7. Tests (per the hard rule for non-tweak changes)

- Model unit: `setItemReminder` / `clearItemReminder` mutate the right subdoc; clearing leaves the item in place.
- Controller unit: 403 when caller isn't owner/assignee; 400 for past `scheduledFor`; happy path returns populated plan.
- Cron unit: given an in-memory plan with one due reminder and one future reminder, only the due one is dispatched; status flips to `sent`; completed items have their reminder auto-cancelled.
- Notification service: `task_reminder` respects the new `taskReminder` channel preference (push off → no push, in-app on → notification record still created).

---

## 8. Open questions to resolve before coding

1. Do we want the **local-schedule mirror** in v1, or save it for Phase 2? (Recommendation: skip; minute cron is enough for now.)
2. Should the chip on the card show on **all** plan items, or only when a reminder is set? (Recommendation: only when set; access to "add reminder" comes from the row's overflow / detail modal to keep the card clean.)
3. Any constraint on **how far in the future** a reminder can be set? Practically it can only be today's plan, so it's already bounded by ~24h — fine to leave unbounded.
