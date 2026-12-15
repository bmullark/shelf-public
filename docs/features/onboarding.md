# Welcome Wizard (onboarding)

> Status: **implemented** (Dec 2026, mobile). Design notes: [User onboarding](../future/user-onboarding.md) ·
> [UX review phase E](../design/ux-review-trainer-pitch.md).

A four-step wizard shown once, on first launch of the mobile app, to accounts
created after it shipped. It teaches the app's vocabulary (Today · Lists · People)
and lands the user on Today with something to do.

## Who sees it

- `createAccount` (normal and coach signup) sets `User.onboarding.pending = true`.
- Accounts created before the wizard have no `pending` flag and never see it.
- `AppNavigator` opens the authenticated stack on `Welcome` while
  `needsOnboarding(user)` is true. Web users who signed up on web see it on their
  first mobile login.
- Finishing **or** skipping calls `PUT /users/me` with
  `{ onboarding: { completed: true, useCases } }`, which clears `pending`, stores
  `completedAt` and the chosen use cases, and updates the stored user so the wizard
  doesn't show again.

## Steps

| Step | Content | Saves |
|---|---|---|
| Welcome | What Today, Lists and People are for. If a **coaching invite** is pending (e.g. signed up from the coach's email), an Accept/Decline card. Coaching invites are never auto-accepted. | Accept/decline via the invitation endpoints |
| What for? | Training · Household · Shopping · My own tasks (multi-select). Accepting a coach pre-selects Training. | `onboarding.useCases`; Shopping creates a "Shopping" list (everyone already has To Do) |
| Reminders | Daily plan reminder: Morning (7 AM) · Evening (8 PM) · none | `notificationPreferences.dailyPlanReminder` |
| Done | Suggested first actions: **See your training** (coached) or **Build your first programme** (Training), **Set up your household** (Household), **Plan today** (always) | Navigates there with Today underneath |

Household setup reuses `HouseholdWizard`, which creates the household group and
lists and invites a partner or housemates. Push permission is still requested at
signup.

Starter lists and the reminder are best-effort. Only marking onboarding complete
must succeed; if it fails the user can retry.

## Code

| Piece | Where |
|---|---|
| Reducer, step list, starter lists, next steps (unit-tested) | `mobile/src/utils/onboarding.ts` |
| Context provider + steps | `mobile/src/components/onboarding/` |
| Save + navigate | `mobile/src/hooks/useFinishOnboarding.ts` |
| Screen | `mobile/src/screens/WelcomeWizardScreen.tsx` |
| Backend update helper (unit-tested) | `backend/src/utils/onboarding.js` |
| Types | `OnboardingUseCase`, `UserOnboarding`, `OnboardingCompletion`, `PlanReminderChoice` in `packages/shared/src/types.ts` |
| Hook | `useCompleteOnboardingMutation` |

## Not done yet

- A web version. Coaches land on `/clients`, whose empty state already explains
  adding or importing clients.
- Avatar and weight unit in the wizard (both are in Settings).
- A "Preview as client" view for coaches (UX review #14).
