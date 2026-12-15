# UX map

A map of every screen in the web and mobile apps: how you get there, what each screen
does, and which API endpoints it calls. It's the starting point for UX work, endpoint
work and component consolidation. First audit: Dec 2026.

| File | What | Maintained by |
|---|---|---|
| [`screen-map.md`](screen-map.md) | Every route and screen, what it does, where it links, the endpoints it loads and writes, every endpoint's callers, and dead code | `npm run ux-map` (generated) |
| [`ux-map.json`](ux-map.json) | The same data plus each screen's components and visible labels, for tooling | `npm run ux-map` (generated) |
| [`purposes.json`](purposes.json) | One line per screen saying what it does | By hand; `npm run ux-map` fails if a screen is missing |
| This file | Flows, diagrams, audit findings and the component plan | By hand |

**For agents.** To work on a screen, read its row in `screen-map.md` rather than opening
the screen files to find out what it calls. Only open the code once you know what you're
changing. Don't load `ux-map.json` into context; it's large and meant for scripts.

## How the map is built

`tools/ux-map/` reads the code. Nothing in the map is typed in by hand except
`purposes.json`.

- **Screens.** Web routes come from `frontend/src/app/App.tsx`, including the guard
  (Public, Protected, Coaching, Admin). Mobile screens come from `AppNavigator.tsx` and
  `TabNavigator.tsx`.
- **What a screen calls.** The screen file plus every local component it imports
  (stopping at other screens). RTK hooks map to endpoints in
  `packages/shared/src/api.ts`, and each endpoint maps to its Express route.
- **Links.** Web: `navigate()`, `<Link to>` and path literals that match a route. Mobile:
  `navigation.navigate/push/replace/reset` with a registered screen name.
- **Reachability.** Breadth-first from Login and Home (all four tabs on mobile, plus the
  web header). ⚠︎ marks screens you can only reach by URL, deep link or notification.
- **Dead files.** Anything not imported, directly or through type imports, from
  `frontend/src/index.tsx` or `mobile/index.ts`. Tests and stories are ignored.

**Limits.** These are static heuristics. A link built at runtime from a variable (e.g. a
notification's route) isn't seen. Mobile notification taps are listed below by hand.

## Sign-in and entry

### Web

```mermaid
flowchart LR
  visit([Any URL]) --> auth{Signed in?}
  auth -- no --> login[/login/]
  login <--> signup[/signup/]
  login --> coachsignup[/coach/signup/]
  login -- success --> landing{Coach?}
  signup -- success --> landing
  auth -- yes --> guard{Route guard}
  landing -- yes --> clients[/clients/]
  landing -- no --> home[/home/]
  guard -- coach page, not a coach --> coachsignup
  guard -- admin page, not an admin --> home
  guard -- ok --> page[Requested page]
  page -. 401 and refresh fails .-> modal[[Unauthorized modal]] --> login
```

- `/` and unknown paths go to the landing page: `/clients` for coaches, `/home` for
  everyone else (`selectLandingPath`).
- Visiting a protected page signed out goes to `/login`, then back to that page after
  sign-in. Signing in from `/login` directly goes to the landing page.
- Tokens live in `localStorage`. A 401 triggers one refresh (`/auth/refresh`). If that
  fails, the Unauthorized modal sends the user to `/login`.

### Mobile

```mermaid
flowchart LR
  launch([App launch]) --> load[loadInitialAuthState<br/>AsyncStorage]
  load --> auth{Signed in?}
  auth -- no --> Login
  Login <--> Signup
  link([shelf://invite/token]) --> InviteAccept
  InviteAccept -- signed out --> Login
  InviteAccept -- signed out --> Signup
  Signup -- success --> onboard{Onboarding done?}
  Login -- success --> onboard
  auth -- yes --> onboard
  onboard -- no --> Welcome --> TodayTab
  onboard -- yes --> TodayTab
  push([Notification tap]) --> route{type}
  route --> TodayTab & TaskDetail & ListDetail & WorkoutPhase & InviteAccept & Contacts & Notifications
```

**What each notification opens** (`AppNavigator.tsx`). The code can't see these links.

| Notification type | Opens |
|---|---|
| `daily_plan_reminder`, `plan_reminder` | TodayTab, plan wizard open for today or tomorrow |
| `weekly_plan_reminder`, `weekend_plan_reminder` | TodayTab, weekly wizard open |
| `task_assigned`, `task_completed`, `task_status_changed` | TaskDetail |
| `trainer_invitation` | InviteAccept |
| `programme_assigned` | WorkoutPhase |
| `list_shared`, `list_activity_digest` | ListDetail |
| `contact_invitation` | Contacts |
| Workout timer alarm | Brings the app forward |
| Anything else | Notifications |

## Navigation structure

### Web

The sidebar (`AppShell`, with ⌘K and `g` jump keys) is on every page, so every top-level page is one click from
anywhere. Detail pages hang off them:

```mermaid
flowchart TB
  shell((Sidebar)) --> ov[/overview/] & home[/home/] & week[/week/] & cal[/calendar/] & tasks[/tasks/] & lists[/lists/]
  shell -- lists & groups --> listid
  shell -- user menu --> wo[/workouts/] & tb[/template-bank/] & archive[/archive/] & settings[/settings/] & bug[[Report a bug]]
  ov --> listid & evid & taskid
  shell -- coach --> clients[/clients/] & progs[/programmes/] & ex[/exercises/]
  shell -- admin --> admin[/admin/]
  home --> taskid[/tasks/:id/] & listid[/lists/:id/] & evid[/events/:id/] & newtask[/tasks/new/] & week
  lists --> listid & lt[/list-templates/]
  listid --> taskid & evid & evnew[/events/new/]
  cal --> evid & evnew & listid & taskid
  evid --> evedit[/events/:id/edit/]
  tasks --> taskid & newtask
  wo --> wonew[/workouts/new/] & listid & whist[/workouts/history/]
  listid -- programme --> wday[/workouts/day/:id/] --> wact[/workouts/active/:id/]
  wact & whist --> wsess[/workouts/session/:id/]
  shell --> groups[/groups/] --> groupid[/groups/:id/]
  shell --> circle[/circle/] --> person[/circle/:userId/]
  ov --> groupid & person
  clients --> clientid[/clients/:id/] --> csess[/clients/:id/sessions/:id/]
  progs --> pnew[/programmes/new/] & pimp[/programmes/import/] & pid[/programmes/:id/]
  admin --> auser[/admin/users/:id/] & atk[/admin/tickets/]
```

### Mobile

Four tabs; everything else is pushed onto the root stack.

```mermaid
flowchart TB
  subgraph Tabs
    TodayTab
    ListsTab
    CalendarTab
    MoreTab
  end
  TodayTab --> CreateTask & CreateListWizard & EventForm & EventDetail & TaskDetail & WeekOverview & Notifications & WorkoutDay & ActiveWorkout & WorkoutSessionDetail & WorkoutPhase & WorkoutBuilder & InviteAccept
  ListsTab --> ListDetail & CreateListWizard & WorkoutPhase
  CalendarTab --> EventDetail & ListDetail & TaskDetail
  MoreTab --> WeekOverview & People & TaskList & WorkoutHistory & RoundTimer & Notifications & TemplateBank & HouseholdWizard & Settings & NotificationSettings & BugReport
  ListDetail --> TaskDetail & EventDetail & EventForm & CreateListWizard & CreateTask
  TaskDetail --> CreateTask & ActivePractice & ListDetail
  People --> Contacts & CreateGroup & GroupDetail
  EventDetail --> EventForm & ListDetail & TaskDetail
  WorkoutPhase --> WorkoutDay & WorkoutBuilder
  WorkoutDay --> ActiveWorkout & ExerciseHistory & WorkoutBuilder
  ActiveWorkout --> RoundTimer & WorkoutSessionDetail & ExerciseHistory
  WorkoutHistory --> WorkoutList --> WorkoutPhase
  WorkoutSessionDetail --> ExerciseHistory
  GroupDetail --> ListDetail
  Contacts --> ContactSync
  Settings --> Contacts & NotificationSettings
  TemplateBank --> HouseholdWizard --> ListDetail
  ListsByType["ListsByType ⚠︎ (nothing opens it)"]
```

Per-screen detail (what it does, links, loads, writes) is in
[screen-map.md](screen-map.md).

## Audit findings (Dec 2026)

Each finding ends with what to do: **fix**, **remove**, or a **plan** (which future
doc it belongs to).

### Broken or unreachable

None open. The last batch (F2, F3, B1–B6, G1, G2) was fixed on 15 Dec 2026: epoch-string due dates,
the active-workout load, notes on list-less tasks, rest times, session counts, exercises in All tasks,
the template bank's "New task" button, a web session page (`/workouts/session/:id`) for the finish and
history links, and the notification panel, which sat under the page content because the sticky
sidebar had no z-index.

### Dead code

Removed in the theming change (Dec 2026). What's left:

| Platform | Files | Action |
|---|---|---|

### API endpoints no screen uses

22 RTK endpoints have no caller; they're marked ✗ in [screen-map.md](screen-map.md#api-endpoints-163).

| Group | Endpoints | Action |
|---|---|---|
| Auth plumbing | `refreshToken`, `getMe` | **Keep.** The base query refreshes with a raw call. `getMe` could replace `getProfile` |
| Pinning | `getPinnedLists`, `pinList`, `unpinList` | **Remove** if pinning goes through `updateList`. Otherwise wire them up |
| Planning | `autoPopulatePlan`, `reorderPlanItems`, `updateWeeklyPlanItemStatus`, `reorderWeeklyPlanItems`, `getWeeklyPlanItemsForDay` | **Plan:** [planning](../features/planning.md). Reordering was designed but never built in the UI |
| Stats and history | `getTaskHistory`, `getTaskStats`, `getUserCompletionHistory`, `getUserStats`, `getPersonalBest`, `updateExerciseSet` | **Plan:** an insights/progress screen |
| Item template CRUD | `getItemTemplate`, `create/update/deleteItemTemplate` | **Plan:** template management (admin or user templates) |
| Other | `getMyTickets` (no "my reports" screen yet), `deleteNotification` | **Plan** |

**Backend routes with no client endpoint:**

- **Notes API** (`/notes/*`): **plan** or remove. The notes feature was never surfaced.
- **Task types CRUD** (`/types` write routes): **remove**, unless custom types are coming.
- **`DELETE /groups/:id`**: **plan.** There's no delete-group UI.
- **Integration routes**: used by n8n and the triage CLI, as designed.

### Visual (from the screenshots)

The web findings (V1–V4: white cards on the dark theme, the coach nav wrapping, the
phone-width overflow and per-module button drift) were fixed by moving every style onto
theme roles and the web kit; see [theming](../design/theming.md).

**Web, Violet preset** (all 43 routes, 15 Dec 2026):

| # | Where | Finding | Action |
|---|---|---|---|
| V5 | Page width | Three widths with no rule. Full width: Overview, Groups, Circle, All tasks, Clients, project and event lists. A centred ~720px column: Today, Your week, Archive, Settings, Task detail, events, and standard/shopping/household/hobby lists. So `/lists/:id` changes width with the list type | **Plan:** a page-width token per page kind (dashboard vs reading column) in `PageHeader`/the shell |
| V7 | Pages off the kit | Template bank, Workouts (list, day, new, history), Settings, the household-chores wizard and Task detail's "Update State" select look visibly older: filled inputs, bigger radii, their own buttons | **Plan:** move onto `Card`/`Field` (see "Web pages on the kit" below) |
| V8 | Violet type | Violet uses the display face for body text too. At 11–12px (sidebar counts, table meta, timestamps, slashed zeros in dates) it's hard to read | **Plan:** try a plain body font for Violet in the theme lab ([theming](../design/theming.md)) |

**Web vs mobile gaps** (features only one platform has):

| Only on mobile | Only on web |
|---|---|
| Accepting an invite link (`InviteAccept`), onboarding (`Welcome`), contacts and contact sync, notification settings, the notifications list, the rollover review, weekly intentions/capacity/focus lists, exercise history, practice and round timers | Overview, Groups index, managing the Circle, coaching (clients, programmes, exercise bank), admin, Archive, theme lab |

A web user who gets an invite link, or wants to change notifications, has to use the phone.

**Mobile, Violet preset** (all 41 screens, iPhone 17 Pro simulator, debug build, 15 Dec 2026):

| # | Where | Finding | Action |
|---|---|---|---|
| M3 | Back links | Six different back styles: "‹ Back", "← Back to Home", "← Back to Programmes", "×", a chevron next to the title, and the native "‹ Tabs". Most are small, dim purple text | **Plan:** one `ScreenHeader` back pattern ([UI audit](../design/ui-audit.md)) |

## Component consolidation

Both platforms now build on the same token vocabulary
([theming](../design/theming.md)), so a component looks the same on web and mobile
when it uses the same roles.

**Done:**

- **Web kit** in `frontend/src/components/ui`: `Button`/`IconButton`/`buttonClass`, `Card`,
  `PageHeader`, `StatTile`/`StatGrid`, `Chip`/`ChipGroup`/`FilterChips`, `Badge`,
  `Field`/`Input`/`TextArea`/`Select`/`Checkbox`, `Modal`, `EmptyState`/`LoadingState`/
  `ErrorState`. The old `coaching/ui` and `StateIndicators` are folded in. 40 files' buttons
  use `buttonClass`.
- **Mobile `Chip`** primitive replaces `lists/FilterChip`, `weekly-plan/SelectableChip` and
  the guest filter pills (`form/ChipGroup` now renders it).
- **Login/Signup/Coach signup** share one stylesheet.
- **Web back links** are one `BackLink` (`components/ui`): "‹ Back" returns to the page you came
  from (a task opened from a project goes back to the project); opened directly, it names and
  opens a fallback ("‹ Tasks"). Never hardcode a parent route as the back target.
- **Mobile task rows:** `list-detail/ListTaskRow` uses the `Checkbox` primitive (as on Today) and
  sits inside a `TaskGroupCard` (one surface card per section, hairline dividers) on list,
  project and event pages and the recurring-event page's linked tasks; `TaskSection` folds done
  tasks behind "Show n done". Inline adds at the foot of a card use `sub-lists/InlineAddRow`.

**Next:**

- **Rows:** `lists/ListRow`, `PlanItemCard`,
  `weekly-plan/WeeklyPlanItemRow` and `guest-list/GuestRow` should share the `ListRow`
  primitive's layout. On web, merge `TaskItem`, `TaskItemGrouped` and `TaskItemUngrouped`.
- **Re-export shims:** `components/UserAvatar.tsx` and `components/MemberAvatars.tsx` only
  re-export primitives. Point their importers at `@indy-kitty/ui-primitives`.
- **Web pages on the kit:** pages still carry their own card, input and row rules (themed,
  but they won't follow kit-level changes). Move them onto `Card` and `Field` as they're touched.
- **Back links (M3):** one `ScreenHeader` back pattern on mobile (web is done: `BackLink`).

**Pairs to compare across platforms** (same feature, built twice): guest list
(`GuestList/*` ↔ `guest-list/*`), bug report (`BugReportModal` ↔ `BugReportScreen`), event
form (`pages/EventForm/*` ↔ `event-form/*`), weekly plan (`WeeklyPlanWizard` ↔
`weekly-plan/*`), calendar (`Calendar` ↔ `calendar/*`), create task (`CreateTask` steps ↔
`task-form/*`). Their logic is shared in `packages/shared/src/utils`.

## Screenshots

The audit's screenshots come from the showcase and persona seeds (`seedShowcase.js` and
`seedPersonas.js`: demo accounts only, no real data), run locally in the Violet preset. Both
platforms were last retaken on 15 Dec 2026: every web route and every mobile screen.
They're published with the diagrams in the
[Shelf UX Atlas](https://claude.ai/artifact/4vYUyTedehcbzj5ir6C1Y1) (private) rather than
committed, to keep the repo light. To retake them, see
[`tools/ux-map/README.md`](../../tools/ux-map/README.md).

## Keeping it current

[CLAUDE.md](../../CLAUDE.md) makes this part of every change:

1. **Adding, removing or re-linking a screen, or changing which endpoints it calls:** run
   `npm run ux-map` and commit the regenerated files.
2. **New screen:** add its one-line purpose to `purposes.json`. The generator fails
   without it.
3. **Finishing a finding above:** delete its row here, and say so in the PR.
4. **Checking:** `npm run ux-map -- --check` exits 1 if the map is stale.
