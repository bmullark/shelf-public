# Web dashboard ("big-screen planning")

The phone app is for **capture and doing**: jot a task or note, tick off today, run
a workout, glance at an event. The web app is for **sitting down to plan**: see
every list, group and schedule at once, rearrange a week with the mouse, review a
project, run a coaching business. Think *Jira / Datadog for your own life*, with
less ceremony.

Related: [Planning](planning.md) · [Trainer portal](trainer-portal.md) ·
[Events](events.md) · [Invitations & cost-splitting](invitations.md) ·
[Personas](../development/personas.md) · [Family lens](family-lens.md) · [Child accounts (future)](../future/child-accounts-compliance.md) ·
[Theming](../design/theming.md) · [Screen map](../ux/screen-map.md)

---

## Principles

1. **Parity of control, not of layout.** Everything you can do on mobile can be done
   on web, from the place a desk user would look for it. Screens are not copied 1:1.
2. **Wider, not different.** Same theme tokens, same vocabulary (Today, Your week,
   Lists, Programme → Session → Exercise), same list colours. Use mobile as the
   visual reference; web adds density, side-by-side panes and hover affordances.
3. **Mouse and keyboard first-class.** A persistent sidebar, a command palette
   (`⌘K` / `Ctrl K`), `g`-prefixed jump keys, drag to reschedule, inline edit.
4. **Overview before detail.** Every area opens on a summary (counts, progress,
   what's next) and drills into the detail pane, never the other way round.
5. **Group-scoped views.** A Group (people) scopes several Lists (content). Web is
   where you look at "the whole household" or "the whole family" at once.

---

## Information architecture

```
┌ Sidebar ───────────────┐┌ Main ─────────────────────────────────────────────┐
│ Shelf            ⌘K    ││ Page header · actions                              │
│ ◉ Overview             ││                                                    │
│ ☀ Today                ││  (Overview: week strip · projects · events ·       │
│ ▦ Your week            ││   groups · weekly targets)                         │
│ ▤ Calendar             ││                                                    │
│ ─ Lists ────────────── ││                                                    │
│  Projects          3   ││                                                    │
│  Events            2   ││                                                    │
│  Household         1   ││                                                    │
│  Shopping          2   ││                                                    │
│  Workouts          1   ││                                                    │
│  Hobbies …             ││                                                    │
│ ─ Groups ───────────── ││                                                    │
│  Our flat              ││                                                    │
│  Family                ││                                                    │
│ ─ Coaching (coach) ─── ││                                                    │
│  Clients · Programmes  ││                                                    │
│  Exercises             ││                                                    │
│ ───────────────────────││                                                    │
│ Settings · Archive …   ││                                                    │
└────────────────────────┘└────────────────────────────────────────────────────┘
```

- **Sidebar** (`frontend/src/components/Shell/`): primary destinations, list
  *categories* (by `List.type`, with counts, expandable to the lists), groups,
  the coaching section for coaches, and a user menu at the bottom: clicking the
  avatar expands Workouts, Templates, Archive, Settings, Admin and *View as*
  (admins), Report a bug and Log out. Collapsible to icons; a drawer below 900 px.
- **Command palette** (`⌘K`): jump to any page, list or group by name.
- **Jump keys:** `g o` Overview · `g t` Today · `g w` Your week · `g c` Calendar ·
  `g i` Circle · `g l` Lists · `g p` Groups · `?` shows the cheat-sheet.

### Mobile → web mapping

| Mobile | Web | Change |
|---|---|---|
| Today tab (`HomeScreen`) | **Today** (`/home`) | Keep. Wider: plan + suggestions side-by-side. |
| — | **Overview** (`/overview`) | **New.** The dashboard: every list's dated work by week or month (Week / Month toggle, `?view=month`; the group chips narrow it), active projects with progress, upcoming events, group summaries (each opens its group page), the [circle](circle.md) panel (celebrations, invitations, people you follow → `/circle/:userId`), weekly targets. |
| Your week (More) | **Your week** (`/week`) | Promote to primary. Next: drag tasks between days. |
| Calendar tab | **Calendar** (`/calendar`) | Keep; next: week view + group/person filter. |
| Lists tab | Sidebar categories + `/lists` | The sidebar *is* the list index; `/lists` stays as the full grid. |
| List detail | `/lists/:id` | Next: board view (todo / in progress / done columns) for projects. |
| People (More), Group detail | **Groups** (`/groups`, `/groups/:id`) | **New on web (W4).** The group's week, the kitty (balances, settle up, expenses), members, shared lists. Admins create groups, add people (contacts, email search, invite link), promote/remove, and edit settings (W4b). |
| More → Circle (`CircleScreen`) | **Circle** (`/circle`) | Sidebar link. Manage what you share, who you follow and what you receive; see [Circle](circle.md#web). |
| All tasks (More) | `/tasks` | Keep; a filterable, sortable table with state, due date and assignees editable in place (W6b, W6e, W6f). |
| Workout player, round timer | Mobile only | **Cut** from web navigation: a gym activity. Web keeps programme building, history and charts. `/workouts/active/:id` stays reachable for desk use but is not in the sidebar. |
| Quick add sheet | `⌘K` → "New task / note" | Same forms, keyboard-reachable. |
| Template bank, Archive | Sidebar user menu | Keep. |
| Notifications | Header bell (later phase) | |
| Coaching (web-only already) | Sidebar "Coaching" | Keep; trainer dashboard stays the coach landing. |

### Specialised dashboards

Specialised overviews are *lenses on the same data*, unlocked per group or role,
like the trainer portal:

- **Trainer** (exists): clients, programmes, appointments, charts.
- **Family** (W5, [family-lens.md](family-lens.md)): everyone's week side by side on the
  group page (week or month), rotas, and parents' checks on a child's task. Chore
  approval still to come. Candidate for a premium tier.
- **Household** (kitty W4, rotas W5): balances, settle up, shopping, whose turn it is.

---

## Phases

| Phase | Scope | Status |
|---|---|---|
| **W0** | This doc, [personas](../development/personas.md), [child-account compliance questions](../future/child-accounts-compliance.md) | Done |
| **W1** | Persona seed (`seedPersonas.js`): trainer + 15 clients, housemates, family, older family, friend groups, overlapping people. `Group.type` gains `family`. | Done |
| **W2** | App shell: sidebar with list categories + groups + coaching, `⌘K` palette, `g` jump keys. Replaces the top nav. | Done |
| **W3** | Overview dashboard (`/overview`): week strip, projects, events, groups, targets. Default landing for non-coaches. Admin *View as persona* switcher ([personas.md](../development/personas.md#impersonation)). | Done |
| **W4** | Groups on web (`/groups`, `/groups/:id`): the group's week, people, shared lists. Cost-splitting ledger C1–C3 ([invitations.md Track B](invitations.md#track-b--group-cost-splitting-splitwise-style--planned)): expenses (equal/exact), balances, simplified settle-up, record a payment. Housemates' and Weekenders' kitties seeded. | Done |
| **W4b** | Group management on web: create (with type), add people from contacts / email search / invite link, promote and remove, settings (name, type, kitty currency, auto-accept). Fixed `POST /groups` dropping `type`. | Done |
| **W4c** | The kitty on mobile: `GroupDetailScreen` split into Kitty · People · Lists tabs; add expense (`ExpenseFormProvider`), settle up, void. Ledger form logic moved to `packages/shared/src/utils/ledger.ts` for both clients. | Done |
| **W5** | [Family lens](family-lens.md): "Who's doing what" per-person week grid on the group page (`GET /groups/:id/schedule`), chore rotas (`Task.rotation`, turn passes on completion), checks linked to a child's task (`Task.checkOf`). Mobile task detail shows rota turns and check state. Chore approval not built yet. | Done |
| **W5b** | Month view: a Week / Month toggle on the Overview calendar and on the group page's "Who's doing what" (`?view=month`), sharing `MonthGrid` with `/calendar` (`useMonthCursor`, `MonthCard`). Overview's Groups panel opens each group's page. | Done |
| **W6a** | Project board: project lists open on a To do · In progress · Done board (`?view=board`, a List / Board toggle on standard, household and hobby lists too). Drag a card across columns to change its state (Space to pick up / drop by keyboard). Projects show a summary strip: % done, in progress, overdue, due this week, next deadline (`projectSummary` in `packages/shared/src/utils/projectBoard.ts`). Also fixed list pages hiding *in progress* tasks. Secondary pages moved into the sidebar's user menu. | Done |
| **W6b** | `/tasks` as a table: search, state (Open by default), list and *Assigned to me* filters; sort by task, list, state or due date; change state inline. Filters and sort live in the URL (`?state=all&list=…&sort=title&dir=desc`) so a view can be bookmarked. Logic in `packages/shared/src/utils/taskTable.ts`. | Done |
| **W6c** | Drag to reschedule: drag a task or dated list (event, project) to another day on `/calendar`, the Overview month and the Overview week. Time of day and an event's length are kept; recurring-event occurrences don't drag (move those per week on the event). The move shows at once and rolls back if the server refuses it. `CalendarDnd` + `useMovableCalendar` in `frontend/src/components/Calendar/`, date maths in `packages/shared/src/utils/calendarMoves.ts`. The group page's month stays read-only. | Done |
| **W6d** | Notifications bell in the sidebar: unread count, panel with open / accept / decline / mark all read ([notifications.md](notifications.md#web-bell)). Accept/decline logic now shared with mobile. List-type badges use the accent `Badge` (project ones were rendering in the danger colour). | Done |
| **W6e** | Due date editable in place on `/tasks` (keeps the time of day; clearing removes it, `Task.deadline` may be `null`). | Done |
| **W6f** | Assignees editable in place on `/tasks`: click the people cell to tick people on or off (you, anyone already on the task, your contacts; a search box once there are more than eight). Each tick saves at once; the last person can't be removed. Options from `assigneeOptions` in `taskTable.ts`. | Done |
| **W6g** | Coaches' client copies (lists they own with `assignment.trainerClient`) are left out of the sidebar's Lists and Groups; they're under Coaching → Clients, and still on `/lists` and in ⌘K. The client still sees their copy in their own sidebar. `isCoachClientCopy` in `packages/shared/src/utils/programmes.ts`. | Done |

### Gaps the personas exposed

- **Coach sidebar density.** Dana has ~18 workout lists (templates + one copy per
  client). Fixed in W6g: the sidebar shows only the templates; copies sit under
  Coaching → Clients.
- **Cost-splitting.** Built on web (W4) and mobile (W4c). The housemates' bills list
  still holds monthly reminders alongside the kitty.
- **Child accounts.** A child is a normal user today. See
  [child-accounts-compliance.md](../future/child-accounts-compliance.md) before
  building anything child-specific.
