# User Welcome / Onboarding Flow

> Status: **implemented** (Dec 2026) — see [Welcome Wizard](../features/onboarding.md). Kept as the design record.
> Related: [UX review](../design/ux-review-trainer-pitch.md) · [Trainer → client invites](trainer-client-invites.md) ·
> [Invitations](../features/invitations.md).

New users currently land straight on Today after signup with an empty plan. We
want a short welcome flow; plan it before building trainer invites, since the
"Your coach" step depends on it.

## Things to decide when planning

- **Entry points:** plain signup vs signup from an invite link (contact, group,
  trainer). Invite signups should show what they were invited to first.
- **Steps to consider:**
  - Welcome + what the app does (one screen, skippable).
  - Pending invites: accept/decline contact, group and **trainer** invites
    (trainer invites are never auto-accepted).
  - Profile basics: name, avatar, weight unit.
  - Starter lists / templates (household, shopping, workout).
  - Notifications permission + daily plan reminder time.
  - First daily plan (pick a few tasks, or load a session your coach assigned).
- **State:** `User.onboarding = { completedAt, skippedSteps[] }` so it shows once
  and can be resumed; Context + `useReducer` provider for the multi-step flow
  (pattern: `mobile/src/components/task-form/`).
- **Platforms:** mobile first; web gets a lighter version (coaches mostly sign up on web).
- **Coach signup:** should onboarding ask "Are you a coach?" and set
  `User.role = 'coach'` (currently set only by `scripts/seedCoachClient.js`)?
