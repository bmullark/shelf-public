# Mobile WeeklyPlanWizard — Implementation Plan

> **Status: implemented.** Shipped as `mobile/src/components/weekly-plan/WeeklyPlanWizard.tsx`
> (composed of `WeekDayStrip`, `WeeklyPlanItemRow`, `WeeklyDeadlinesSection`) plus
> `PlannedFromWeekSection`. Deep-link routing for `weekly_plan_reminder` /
> `weekend_plan_reminder` is wired in `AppNavigator.tsx` and `NotificationsScreen.tsx`.
> See [Daily & Weekly Planning → Weekly Plan Wizard](../features/planning.md#weekly-plan-wizard-mobile)
> for the current behaviour. The notes below are retained as the original design record.
>
> Notable deviation: the wizard opens the **current** week for every reminder (not "next
> week" for `sunday_evening`) — the reminders all fire inside the week they target and the
> model's week starts Sunday. Deadlines/events surface via in-app `List.deadline` /
> `Task.deadline` only. Backend sends `targetWeekStartDate` in the reminder payload.

The mobile app has no weekly-plan UI. The backend (`backend/src/controllers/weeklyPlanController.js`), data model (`backend/src/models/WeeklyPlan.js`), and shared RTK hooks (`packages/shared/src/api.ts`) are already in place. A reference implementation exists for web: `frontend/src/components/WeeklyPlanWizard/WeeklyPlanWizard.tsx`. This plan ports that to React Native and wires it into HomeScreen + the notification deep-link.

---

## 1. Design decisions

**Match the daily wizard's pattern.** `DailyPlanWizard` is a `Modal` component owned by HomeScreen, opened via `showPlanWizard` state. The weekly wizard should follow the same shape so opening/closing and route-param plumbing work the same way.

**Target week is parameterised.** The component takes a `weekStartDate: string` (YYYY-MM-DD) prop, not "this week" implicitly. Reasoning:
- The `sunday_evening` notification is "plan *next* week"; the `monday_morning` notification is "plan *this* week". The component needs to be told which.
- The `Plan Your Week` button in HomeScreen passes the current week's start by default.

**Surface points.** Three:
1. Notification tap (`weekly_plan_reminder`, `weekend_plan_reminder`) — opens with the appropriate week.
2. A new "Plan your week" entry in the Home FAB / weekly-targets section.
3. Manual entry from a future "Week" tab if/when one ships.

**v1 scope.** Add/remove tasks per day, change a task's day. Out of scope: drag-to-reorder within a day (the backend `reorderWeeklyPlanItems` endpoint exists but the daily wizard doesn't do this either), status changes from the wizard.

---

## 2. New mobile files

### 2.1 `mobile/src/components/WeeklyPlanWizard.tsx` (new)
A `Modal` mirroring `DailyPlanWizard.tsx`'s layout:

```tsx
interface WeeklyPlanWizardProps {
  visible: boolean;
  onClose: () => void;
  /** Week start date (Sunday, YYYY-MM-DD). Defaults to current week. */
  weekStartDate: string;
}
```

Sections (top to bottom):

1. **Header** — `✕` close, `📆 Plan Your Week`, subtitle showing "Week of May 25 – May 31".
2. **Day strip** — horizontal `Sun…Sat` pills. Each pill shows a count badge of how many tasks are scheduled for that day. Tapping a pill sets the active day. Today's pill gets the primary accent.
3. **Active day list** — the tasks already scheduled for the selected day. Each row: title, "Move to" dropdown (re-targets `estimatedDay` via `useUpdateWeeklyPlanItemEstimatedDayMutation`), and an `✕` remove (`useRemoveTaskFromWeeklyPlanMutation`).
4. **Add tasks** — reuse `CategoryTaskPicker` from `mobile/src/components/CategoryTaskPicker.tsx` (the same browser the daily wizard uses). On select, call `useAddTaskToWeeklyPlanMutation` with `{ taskId, estimatedDay: activeDay, date: weekStartDate }`.
5. **Footer** — `Done` calls `useConfirmWeeklyPlanMutation` (best-effort, non-fatal) and `onClose()`. Secondary `Cancel`.

Data fetching: `useGetWeeklyPlanByDateQuery({ date: weekStartDate })`. Use `By Date` not `ThisWeek` so the same hook handles next week.

Empty state: when the active day has no tasks, render "No tasks scheduled for this day — add some below." (Match the web copy.)

### 2.2 No new screen
The wizard is a modal owned by HomeScreen, not a top-level stack screen — same as `DailyPlanWizard`. Don't add a route for it.

---

## 3. HomeScreen wiring — `mobile/src/screens/HomeScreen.tsx`

### 3.1 New state
```tsx
const [showWeeklyWizard, setShowWeeklyWizard] = useState(false);
const [weeklyWizardStartDate, setWeeklyWizardStartDate] = useState<string>(
  computeWeekStart(new Date()),
);
```
Helper `computeWeekStart(date)` returns the Sunday of the given date's week, formatted YYYY-MM-DD UTC — mirrors `WeeklyPlan.getWeekStart` server-side.

### 3.2 Route param consumer
Extend the existing `route.params` reader (added in the daily deep-link fix) to also accept `openWeeklyWizard?: boolean` and `weekStartDate?: string`:

```tsx
useEffect(() => {
  if (!route.params?.openWeeklyWizard) return;
  if (route.params.weekStartDate) setWeeklyWizardStartDate(route.params.weekStartDate);
  setShowWeeklyWizard(true);
  tabNavigation.setParams({ openWeeklyWizard: undefined, weekStartDate: undefined });
}, [route.params?.openWeeklyWizard, route.params?.weekStartDate, tabNavigation]);
```

### 3.3 Render
Next to the existing `<DailyPlanWizard … />`:
```tsx
<WeeklyPlanWizard
  visible={showWeeklyWizard}
  onClose={() => setShowWeeklyWizard(false)}
  weekStartDate={weeklyWizardStartDate}
/>
```

### 3.4 Manual trigger
Add a button in the existing "Weekly targets" / week-related area on HomeScreen that calls `setShowWeeklyWizard(true)`. Copy: "Plan your week →". This is where users will discover the wizard outside of notifications.

---

## 4. Notification deep-link wiring

### 4.1 Type plumbing — `mobile/src/navigation/TabNavigator.tsx`
Extend `TodayTab` params:
```ts
TodayTab: {
  openPlanWizard?: boolean;
  planDate?: string;
  openWeeklyWizard?: boolean;
  weekStartDate?: string;
} | undefined;
```

### 4.2 Push handler — `mobile/src/navigation/AppNavigator.tsx`
Replace the current TODO branch:
```ts
} else if (
  data.type === 'weekly_plan_reminder' ||
  data.type === 'weekend_plan_reminder'
) {
  const weekStartDate = data.targetWeekStartDate || computeNextOrCurrentWeekStart(data.type, data.reminderTime);
  navigationRef.navigate('Tabs', {
    screen: 'TodayTab',
    params: { openWeeklyWizard: true, weekStartDate },
  });
}
```
Helper rules:
- `weekly_plan_reminder` + `sunday_evening` → **next** week (today's Sunday is the start; this notification fires on Sunday evening for the week starting *next* Sunday in 0-indexed terms — confirm against `WeeklyPlan.getWeekStart` semantics before shipping).
- `weekly_plan_reminder` + `monday_morning` → **current** week.
- `weekend_plan_reminder` → current week (it fires Fri evening for the upcoming weekend).

Cleanest: pass `targetWeekStartDate` in the push payload at send time (see §6) so the client doesn't recompute.

### 4.3 In-app list — `mobile/src/screens/NotificationsScreen.tsx`
Mirror the daily branch added in the previous PR — read `notification.type`, navigate to `Tabs` with the weekly params.

---

## 5. Shared package

No type changes (the `WeeklyPlan`, `WeeklyPlanItem`, etc. types already exist in `packages/shared/src/types.ts`). No new RTK hooks (all the needed mutations and queries are already exported). The wizard composes existing hooks.

---

## 6. Backend — small additive change

Mirror the daily-plan reminder fix from the previous PR: include the target week start in the push payload so the client doesn't have to recompute.

`backend/src/utils/notificationService.js` — `sendWeeklyPlanReminder` and `sendWeekendPlanReminder`:
```js
const target = computeTargetWeekStart(time);  // Sunday YYYY-MM-DD UTC
data: { reminderTime: time, targetWeekStartDate: target },
```
Computation rule:
- `sundayevening` → next Sunday.
- `monday_morning` → the previous Sunday (this week's start).
- weekend → this week's start.

Tiny helper colocated in `notificationService.js`. No new endpoint, no model change.

---

## 7. Docs to update on ship

- `docs/features/notifications.md` — Update the "Deep-link routing on tap" table: change the `weekly_plan_reminder` / `weekend_plan_reminder` row from "→ Tabs (Home)" to "→ TodayTab with `{ openWeeklyWizard: true, weekStartDate }`". Remove the "Once `WeeklyPlanWizard` lands…" note.
- `docs/features/planning.md` — Add a short "Weekly Plan Wizard" subsection under Weekly Plan, listing the component file and how it's surfaced (notification deep link + Home button).
- `docs/architecture/api-reference.md` — No change (no API change).

---

## 8. Tests

- Component: render with a fixed `weekStartDate`, assert the day pills count tasks correctly given a mocked `useGetWeeklyPlanByDateQuery` result.
- Component: tapping a day pill changes the active day; tapping `+ Add` calls `addTaskToWeeklyPlan` with the right `estimatedDay`.
- Component: changing a task's day via the dropdown calls `updateEstimatedDay`.
- Deep link unit: given a push payload with `type: weekly_plan_reminder` and `reminderTime: sunday_evening`, the navigator dispatches `Tabs/TodayTab` with `openWeeklyWizard: true` and the next-Sunday `weekStartDate`.

---

## 9. Open questions

1. **Where does the wizard surface from on HomeScreen?** Inside the existing `WeeklyTargetsSection`, or as a new entry in the FAB menu, or both? Recommendation: a small "Plan your week" link in `WeeklyTargetsSection`'s header. The FAB stays scoped to "today" actions.
2. **Should we add drag-to-reorder within a day in v1?** No — daily wizard doesn't do it either, and `updateEstimatedDay` already handles cross-day moves. Reorder is its own follow-up.
3. **What about a `quickItems` analog for the week?** The data model doesn't have weekly quick items, and the daily wizard's quick items are specifically for "today only" things. Skip — if you want a quick item for a future day, add it to that day's daily plan instead.

---

## 10. UX feedback from first in-app testing (2026-08-25)

First real run-through with the wizard live. Split into tweaks already applied and
design work deferred (do **not** build the deferred items without a fresh go-ahead).

### Applied now (copy / small UI)
- **"Away this week?" selection was ambiguous.** It was one toggle chip that swapped
  both its label and its fill, so you couldn't tell the current state at a glance.
  Now two explicit single-select chips ("Around as usual" / "I'm away"), defaulting
  to "Around as usual".
- **Sunday can also be for socialising.** Added `'social'` ("See people") to
  `CapacitySundayMode` alongside `prep` / `rest` (shared type + backend model enum +
  route validator + the `SUNDAY` chips + docs).
- **Removed AI writing tells.** Stripped em-dashes ("—") from user-facing wizard copy
  in favour of plain punctuation. Keep future copy free of them.
- **Colloquial voice.** Placeholder now reads "e.g. Call yer ma, tidy the garage…"
  (Dublinese — initial users are the author's friends). Treat this as the intended
  tone for microcopy going forward.

### Deferred — needs design before building

1. **What happens to an intent that's typed in Step 2?** Today a free-text intent is
   stored only as a `WeeklyIntent.label` — it never becomes a real `Task` and never
   lands on a day. Desired behaviour, to design:
   - An intent that *matches existing content* (e.g. "Tidy the garage" living in a
     household-chores list) should **link to that task** rather than duplicate it as
     loose text — surface a match/suggest step or a picker.
   - An intent with *no match* (e.g. "Call yer ma") should **create a basic Task**
     that can then be slotted onto a day in Step 4.
   - Open: where does the created task live (an "inbox"/unfiled list vs. a chosen
     list)? How is a fuzzy match surfaced without nagging? Ties into the browse
     hierarchy work below.
2. **Step 4 (day assignment) should reflect the earlier steps.** Right now Step 4 is a
   blank day grid + generic task browser, ignoring Steps 1–2. It should visualise the
   week's inputs: if the user picked "a project" as a focus, suggest committable
   project tasks; ongoing commitments (gym sessions, quota intents) should show as
   clear, pre-shaped suggestions rather than being re-found from scratch. Essentially:
   feed capacity + intents into the day-planning surface.
3. **Task browsing needs a hierarchy / categorisation.** In the "Add tasks" browser,
   granularity is inconsistent: "pushups" surfaces as a top-level pick when it should
   sit under "Exercise"/"Workout", whereas a single concrete chore like "empty the
   dishwasher" is the right grain (better than a vague "do chores"). Needs a model for
   when to show a **container/category** vs. an **individual task** in search. Ties
   into item 1 (matching typed intents to existing content).
