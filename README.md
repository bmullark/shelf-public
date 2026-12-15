# Shelf

Yeah yeah yeah yet another to do list app. It seems everyone has built their own household admin or gym planner app. This is different, this is both! It's also collaborative, everything you do or commit to can be shared with others, if you want it to be. 

The core concept is that everything anyone does is an item on a list. A workout programme is a list of planned sessions, a session is a list of exercises. An item belongs on a shopping list, completing that shopping list is a task on a to do list. 

The motivation formed out of a few life issues: 
  - Household organisation: Myself and my partner would forever text to add something to a shopping list, which wouldnt be noticed till the other person is home. Or we'd both go to the shop on the way home and we'd end up with two of everything. So my shopping list is a living shared list, either of us can update it and see what's on it in real time. 
  - Physio plans on an excel sheet: My physio would give me plans on an excel spreadsheet, which is handy for keeping logs, but annoying to use while in the gym. So now there's a full workout builder with a bank of exercises. My physio can build a workout through the app and assign it to me. He can see when I complete a workout and track my progress. I can see an overview of the session before I begin, along with recent history and exercise info. During the workout I have live instruction, rest timers, and logs.
  - ADHD struggles: like many with ADHD I have infinite projects that get periods of focus then left by the wayside before completion. I also work well with schedules, but hate committing to a fixed schedule. I train bjj and go to the gym, I have apps I want to build and songs I want to produce. I take piano lessons and Italian lessons. I like to feel how my body is before committing to training, so usually take that day by day, but some things .e.g piano lessons are at fixed times. The daily and weekly planners allow me to visualise my time, what I want to get done during a week, and fit in what I want when I want with a lot of flexibility to change.  

The result falls somewhere between Jira, Notion, Splitwise, and whatever your favourite gym app is. 

iOS/Android (Expo), web (React) and a Node/MongoDB API
in one TypeScript monorepo.

## What it does
Shelf puts the things that compete for your day (chores, errands, projects,
plans with friends, training) in one place, and then helps you decide what to do
today. The phone app is for capturing things and getting them done. The web app is
for sitting down to plan.

**Plan the day, not every task.** *Today* draws on all your lists: tasks, chores
that are due, upcoming events and your next workout. You don't get a reminder for
every task. Instead there is one planning check-in each morning or evening.
Unfinished items carry over for review, suggestions are weighted by deadlines and
weekly targets, and a weekly plan sets out which day each task falls on.

**Lists that fit the job.** Each list type behaves differently. To-dos, shopping,
household chores that repeat, projects with deadlines, hobbies with weekly targets
and events all have their own list type. Events can hold people and their replies,
prep tasks, sub-lists and a guest list. Recurring events (a lesson every Tuesday)
can be cancelled or moved one week at a time. You can leave notes on any list or
item for context.

**Built for sharing.** Lists can be shared with a person or a group, such as a
household, a set of friends or a team. You can invite people by link or email, or
find contacts already on the app by matching their hashed phone number or email.
Groups have:
- a **kitty** for splitting costs, with balances and settle-up
- **rotas** for taking turns on chores
- a **family view** of who is doing what this week

*Circle* is opt-in: you can share your day, week or a list with friends, who can
cheer you on, leave a note or send a gentle nudge.

**A training log that keeps up mid-set.** Training is organised as Programme →
Session → Exercise. The workout player goes set by set, with supersets, rest
timers and exercise swaps. It works offline and syncs when the connection returns.
It also has a round timer for boxing and BJJ, plus history, personal bests and
progress charts.

**A portal for personal trainers (web).** Coaches can:
- invite clients, who must accept
- build programmes with drag and drop or import them from a spreadsheet
- give each client their own copy of a programme
- book appointments
- see which clients need attention

**Run like a product.** The app has an onboarding wizard, in-app bug reports that
are triaged automatically, themeable looks and an admin panel with an audit log.


## Try it

```bash
cd backend && SHOWCASE_PASSWORD='choose-one' node src/scripts/seedShowcase.js
```

This creates `alex@example.com` (everyday user and coached client), `sam@example.com`
(partner with a shared household) and `jordan@example.com` (coach, web `/clients`).
See [Local setup](docs/deployment/local-setup.md#showcase-data-seedshowcasejs).

## Engineering notes

- **One source of truth for types and data access:** every endpoint has a typed
  RTK Query hook in `packages/shared`, used by both web and mobile.
- **Three-tier task model:** `ItemTemplate` → `Task` (with overrides) →
  `TaskCompletion` (with per-set execution data), so history survives edits.
- **Copy-on-assign coaching:** a client gets their own copy of a programme;
  completion history stays with the copy.
- **Recurring events** are expanded on read, with per-occurrence cancel and move.
- **Automation with n8n** ([`integrations/n8n`](integrations/n8n)): a wedding
  site's RSVPs reach an event's guest list through a webhook plus an hourly full
  sync, authenticated by list-scoped, revocable integration tokens. A second
  workflow triages in-app bug reports with the Claude API and opens GitHub issues,
  which a GitHub Action turns into proposed fixes as PRs. Workflow JSON is
  generated from code, and the Code nodes are unit-tested
  (`npm run test:integrations`). Guides: [guest lists](docs/features/guest-lists.md),
  [bug reports](docs/features/bug-reports.md), [n8n setup](docs/guides/n8n-setup.md).
- **Tests:** Jest on the API (models, controllers, pure utils), the web app and
  the mobile app's logic; lint and type-check run across all workspaces.

---

## UX map

`npm run ux-map` reads the code and writes a map of every screen: 43 web routes and
41 mobile screens. For each one it lists where it links, the endpoints it loads and
writes, and whether you can reach it from Home. 191 API endpoints are traced to their callers.
`npm run ux-map -- --check` fails when the committed map no longer matches the code.

- [Screen map](docs/ux/screen-map.md) (generated): every route, its links, reads and writes
- [Flows and audit](docs/ux/README.md): sign-in, navigation, notification routing, findings

**Web.** The sidebar is on every page; detail pages hang off it.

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

**Mobile.** Four tabs; everything else is pushed onto the root stack.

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
```

---

## Repo structure

```
indy-kitty/
├── backend/          # Node.js + Express + MongoDB API
├── frontend/         # React 18 web app
├── mobile/           # React Native / Expo mobile app
├── packages/
│   └── shared/       # Shared types (types.ts) and RTK Query hooks (api.ts)
├── integrations/     # n8n workflows (generated + tested) and the triage CLI
└── docs/             # All technical documentation
```

npm workspaces monorepo. `packages/shared` is the single source of truth for types and API hooks — never duplicate them in platform packages.

---

## Quick start

```bash
npm install && npm install --workspace=mobile --legacy-peer-deps

# In separate terminals:
npm run web                   # React frontend → http://localhost:3000
cd backend && npm run dev     # Express API    → http://localhost:5000
npm run mobile:start          # Expo dev server
```

See [`docs/deployment/local-setup.md`](docs/deployment/local-setup.md) for environment config, MongoDB setup, and seeding scripts.

---

## Documentation

Full docs live in [`docs/`](docs/README.md).

| Section | What's in there |
|---|---|
| [Architecture](docs/architecture/overview.md) | System diagram, request flow, tech choices |
| [Data Models](docs/architecture/data-models.md) | MongoDB schemas and field reference |
| [API Reference](docs/architecture/api-reference.md) | All REST endpoints |
| [Monorepo](docs/architecture/monorepo.md) | Workspace layout and shared package boundaries |
| [Task & List System](docs/features/task-list-system.md) | Core entities, list types, task states |
| [Workout Tracking](docs/features/workout.md) | Phases, sessions, exercise logging |
| [Planning](docs/features/planning.md) | Daily shelf, weekly planner |
| [Templates](docs/features/templates.md) | Item and list template bank |
| [Notifications](docs/features/notifications.md) | Push notification model and scheduling |
| [Design System](docs/design/theme.md) | Frosted glass theme, colours, typography |
| [Local Setup](docs/deployment/local-setup.md) | Dev prerequisites and environment config |
| [Server Setup](docs/deployment/server-setup.md) | Ubuntu, PM2, Nginx, MongoDB Atlas |
| [Deployment Checklist](docs/deployment/checklist.md) | Step-by-step release checklist |
| [Standards](docs/development/standards.md) | Coding rules, testing, PR workflow |

---

## Tech stack

| Layer | Tech |
|---|---|
| Backend | Node.js, Express, Mongoose, JWT |
| Frontend | React 18, TypeScript, Redux Toolkit + RTK Query |
| Mobile | React Native, Expo |
| Shared | TypeScript, RTK Query |
| Database | MongoDB (Atlas) |
