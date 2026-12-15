# UX Review — Trainer Pitch Readiness

> Status: **Phases A–E done** (2026-12-01; branches `feat/ux-trainer-handoff` → `feat/ux-trainer-onboarding` → `feat/ux-clarity` → `feat/ux-trainer-value` → `feat/ux-welcome-wizard`, stacked).
> Method: code walk-through of mobile + web navigation, screens and copy (not a
> moderated user test). Follow-on: [User onboarding](../future/user-onboarding.md)
> welcome wizard, built after the P0/P1 items here.
> Related: [Trainer Portal](../features/trainer-portal.md) ·
> [Trainer → client invites](../future/trainer-client-invites.md) ·
> [UI Audit](ui-audit.md) (visual consistency — this doc covers flow and comprehension).

## Goal

Pitch the app to a personal trainer whose programmes are already used in the
workout builder. Success means three people each "get it" quickly:

| Persona | Platform | Must understand within a minute |
|---|---|---|
| **Client** (new user, invited by trainer) | Mobile | "My coach's programme is here; tap to start today's session." |
| **Everyday user** (client, later partner/housemates) | Mobile | "This is my daily plan + shared lists for life admin." |
| **Trainer** | Web | "I can build/import programmes, assign them, and see who's training." |

The app is feature-rich; the gap is **orientation**: nothing tells a new user what
the app is, and the trainer→client path has no visible handoff.

---

## Findings

Severity: **P0** blocks the pitch · **P1** hurts first impressions · **P2** polish.

### Client experience (mobile)

**1. P0 — Clients can delete sessions from their coach's programme.**
`WorkoutPhaseScreen` shows a trash icon on every session, and since the
"clear completed" fix (`4ec7d3c`) `PATCH /tasks/:id/archive` allows any list
member/assignee — which includes the client on a trainer-assigned copy. Before
that fix it was owner-only, so this is a regression.
*Fix:* archive stays member-wide for ordinary shared lists, but on lists with
`assignment` set only the owner (trainer) may archive; hide the trash/add/edit
affordances on assigned copies for the client.

**2. P0 — An assigned programme is invisible as "from your coach".**
It appears as one more row under Lists → Workouts, indistinguishable from the
user's own programmes. Today (the landing tab) never mentions it. There is no
notification when a programme is assigned (`trainerProgrammeController` sends
none), so the client doesn't know to look.
*Fix:*
- **"Your training" card on Today**: coach name, current programme, next session
  with a **Start** button (falls back to the user's own most recent programme).
- "From {coach}" badge on the programme row and header.
- `programme_assigned` notification (in-app + push) deep-linking to the programme.

**3. P1 — Workouts are 2–3 taps deep.** Path is Lists → scroll to Workouts →
programme → session → Start. `WorkoutList` is only reachable from Workout history;
Round timer and history sit in More. For a gym client this is the primary job.
*Fix:* the Today card (#2) is the main entry. Keep four tabs; in Lists, sort the
Workouts section first when the user has an assigned programme.

**4. P1 — Today is overloaded and has no first-run state.** Up to eight stacked
sections (weekly targets, plan-your-week card, schedule, event prep,
planned-from-week, shelf, chore suggestions, pinned lists) plus a four-option FAB.
A new user sees mostly empty sections and "Your shelf is empty" with no
explanation of what a shelf is.
*Fix:* hide sections with no content; one empty-state hero for new users
("Plan your day" + "Start a workout" + "Create a list"); chore suggestions only
once a household list exists.

**5. P1 — Vocabulary drifts.** Same concept, different words:

| Concept | Words in use | Recommended |
|---|---|---|
| A to-do | task, **job** (13 files: "New Job", "Edit Job"), item, chore | **Task** (chore only inside household) |
| Today's plan | shelf, "Your Shelf", day plan, Today | **Today** / "Today's plan" |
| Workout structure | programme, **phase**, workout program, workout day, workouts | **Programme → Session → Exercise** (already the documented model) |
| App name | Shelf, The Shelf, D'Shelf | One name everywhere |

"Shelf" is a nice brand but as a feature name it needs explaining; using
"Today" for the screen and keeping "Shelf" as the app name avoids that.

**6. P2 — Signup asks for phone up front.** Make it optional/later (contact
sync can request it).

**7. P2 — Household/partner setup is hidden.** "Set up household" lives in More →
Setup; groups live in People. This is the bridge from fitness to life admin and
belongs in onboarding and the Lists empty state.

### Trainer experience (web)

**8. P0 — Adding a client doesn't invite them.** Existing users are linked
silently without consent; new emails get nothing ("No app account" badge, and the
trainer must tell the client to sign up). This is the trainer's very first action.
*Fix:* promote [trainer-client-invites.md](../future/trainer-client-invites.md)
from on-hold to P0 — email + in-app invite, explicit accept.

**9. P0 — Coaching nav is shown to every user.** All web users see 9 top-level
links plus Clients / Programmes / Exercises; `User.role: 'coach'` exists but
nothing sets it outside a seed script and nothing reads it.
*Fix:* show the Coaching group only for coaches; set the role via "I'm a coach"
in onboarding (and a Settings toggle). Make the coach's web landing `/clients`.

**10. P1 — No "who needs attention" view.** The Clients page shows totals but a
trainer's daily question is *who hasn't trained, whose programme is ending, who
am I seeing today*.
*Fix:* an attention strip on `/clients`: no workout in 7+ days, invite pending,
appointments today, no current programme. Data is already in `stats`.

**11. P1 — Web nav labels.** "Jobs" (→ Tasks), "Bank" (template bank) sits next
to "Exercises" (exercise bank) — two banks. Group personal links vs coaching
links visually, and rename "Bank" → "Templates".

**12. P2 — Dead page.** `frontend/src/pages/Today` is not routed; delete it or
route it.

**13. P2 — Billing placeholder card.** Fine for a demo only if it reads clearly as
"coming soon"; otherwise hide until payments ship.

**14. P2 — No client-eye preview.** A "Preview as client" or screenshot of the
mobile Today card on the client page would help the trainer explain the app.

---

## Implementation plan

Ordered so each phase is a shippable PR on its own branch.

| Phase | Items | Notes |
|---|---|---|
| **A — Safety + handoff** ✅ | #1 assigned-copy permissions · #2 Today training card, coach badge, `programme_assigned` notification | Done. The coach badge on the *Lists* row moved to C (ListsScreen needs splitting first). |
| **B — Trainer onboarding** ✅ | #8 invites (per existing plan) · #9 role gating + coach landing | Done. Coaches come from a separate coach signup (or admin); added an [admin panel](../features/admin-panel.md) with payment status. |
| **C — Clarity** ✅ | #5 vocabulary pass · #4 Today progressive disclosure · #11 web nav labels · #3 Lists ordering | Done. App name **Shelf** everywhere; Job → Task; "Your Shelf" → "Today's plan"; workout copy uses Programme → Session; web nav Jobs → Tasks, Bank → Templates. Today: welcome hero for first-run users (other sections already hid when empty; chore suggestions only appear with household chores). Lists split into `components/lists/`; Workouts first + "From {coach}" badge for coached users. |
| **D — Trainer value** ✅ | #10 attention strip · #13 billing copy · #12 dead page | Done. `AttentionStrip` on `/clients` (appointment today · no workout 7+ days · no current programme · invite not accepted); billing card shows a single "coming soon" line until billing data exists; `pages/Today` deleted. |
| **E — Welcome wizard** ✅ | See below | Done (mobile): [Welcome Wizard](../features/onboarding.md). Coach invite accept, use cases (Shopping list created), plan reminder, suggested first action. #6 was already done (phone optional); #7 is covered by the Household option; #14 is still open. Coach path on web is covered by coach signup → `/clients`. |

P2 items #6, #7, #14 fold into E or later.


### How the welcome wizard builds on this

The wizard in [user-onboarding.md](../future/user-onboarding.md) should teach the
*fixed* vocabulary and land the user on the *new* Today:

1. Invited by a coach → "Your coach" accept step → "Your training" card preview.
2. "What do you want to use Shelf for?" (Training · Household · Shopping · My own tasks)
   → creates starter lists; Household offers inviting a partner/housemate.
3. Notifications + plan reminder time.
4. Coach path on web: "I'm a coach" → role set → Clients empty state with import/add.
