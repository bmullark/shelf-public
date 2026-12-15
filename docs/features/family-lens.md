# Family lens (W5)

A view over a group's shared lists that answers **who's doing what this week**,
plus two pieces of household machinery that were missing: chores that take turns
(**rotas**) and parents' **checks** on a child's task. Built for the Brennans
(parents + two children) but works for any group: the housemates' chore rota
uses the same thing.

Related: [Web dashboard](web-dashboard.md) · [Personas](../development/personas.md) ·
[Child accounts (future)](../future/child-accounts-compliance.md) ·
[Invitations & cost-splitting](invitations.md)

---

## Who's doing what

The group page on web (`/groups/:id`) opens with a grid: one row per member, one
column per day, paged by week. Each cell holds that person's dated tasks and the
recurring-event occurrences they go to (a lesson lists both the child and the
parent driving). Under each name, "N regular jobs" counts their undated recurring
jobs and rota turns (hover for the list).

- **Data:** `GET /groups/:id/schedule?from=&to=` ([API](../architecture/api-reference.md#get-groupsidschedulefromto)).
  Grouping by person is pure and shared: `scheduleByPerson` in
  `packages/shared/src/utils/familyLens.ts`.
- **Privacy:** only lists the viewer is on count. The parents-only *Family admin*
  list shows up for Claire and Mark, never for Mia or Finn. Private tasks stay
  with their owner.
- **Month:** the Week / Month toggle (`?view=month`) swaps the grid for a month
  calendar of the same data, each item titled with who does it ("Piano lesson · Mia & Claire").
  Built by `scheduleDayBuckets`.
- **Who sees it:** every member. It only shows what each person could already see
  in those lists, put side by side.

## Rotas

A rota is **one task** whose assignee takes turns (`Task.rotation { members, turn }`):

- `members[turn]` is the only assignee, already accepted (everyone on a rota agreed to it).
- Completing it (`POST /completions/tasks/:id`) passes the turn to the next person,
  **whoever** did it. A missed week stays with the same person until it's done:
  "it's your turn until you do it", not "it changed on Monday".
- Anyone on the rota can complete it; "Skip" on web passes the turn without a completion.
- Everyone on the rota must be on the task's list.

On web, the **Rotas** card on the group page lists each rota in turn order with
*Done* / *Skip*, and **New rota** creates one (chore, list, how often, people in
order). Mobile task detail shows whose turn it is and who's next; ticking the task
off on mobile passes the turn as on web.

This replaces the seed's old workaround (one recurring chore per person, shifted a
week at a time).

## Checks

A check is an ordinary task with `checkOf` pointing at the task being checked:
"Check Mia's maths worksheet" → *Maths worksheet: fractions*. The grid shows a
check's state from the checked task:

| Badge | Meaning |
|---|---|
| waiting | the child hasn't finished yet |
| ready to check | the child's task is done; over to the parent |
| checked | the check itself is done |

A group admin looking at a non-admin's task (a parent at a child's) gets an
**add a check** button on it if it has none: it creates the check on the same
list and due date, assigned to the admin. Mobile task detail shows what a check
checks and its state.

## Not built yet

- Approving chores (a child ticks it, a parent confirms).
- Creating rotas or checks from mobile (they're created on web; mobile shows and completes them).
- Anything child-specific in accounts: see [child-accounts-compliance.md](../future/child-accounts-compliance.md).
