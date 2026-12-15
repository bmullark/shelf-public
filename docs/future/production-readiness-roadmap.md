# Production-Readiness Roadmap

> Status: **proposed** (audit of 2026-11-23, taken from `feat/shelf-ux-focus-timer`). This is a six-week plan to bring Shelf from a "working personal app" to a professional production standard. Each phase ships as its own feature branch and PR, following the rules in [CLAUDE.md](../../CLAUDE.md).

Related: [Testing Strategy](testing-strategy.md) · [Deployment Checklist](../deployment/checklist.md) · [Server Setup](../deployment/server-setup.md) · [UI Audit](../design/ui-audit.md)

---

## 1. Where things stand

| Area | State |
|---|---|
| Size | backend about 17k LOC; mobile about 31k; web about 15k; shared about 3.5k |
| Lint | 0 errors, **154 warnings**, most of them unused RN styles |
| Type-check | clean |
| Tests | about 320 passing. Backend covers models and utils only, with **0 controller or route tests**. Mobile covers utils plus 3 component tests. Web covers the builder and coaching components. |
| CI | **none.** There is no `.github/workflows`, so lint, type-check and tests only run when someone remembers to run them. |
| Branches | 7 commits on this branch not yet on master. `feat/trainer-portal` (+12.6k lines) is unmerged. About 25 stale local branches. |
| Files over 300 lines | **54**, several of them over 900 (see §2.3) |

The foundations are good. The monorepo boundaries are respected, the shared RTK Query layer is in place, the theme and primitives packages exist, refresh tokens rotate per device, and routes are mostly validated. The gaps are in **operational maturity** (CI, observability, deploys, backups), **security hardening**, **account lifecycle** (store-mandated features), and **finishing the decomposition** the standards already call for.

---

## 2. Code cleanup plan

### 2.1 Bugs and risks found during the audit (fix first)

| # | Issue | Where | Fix |
|---|---|---|---|
| ✅ B1 | `refresh` calls `generateTokens(user._id)` without `clientType`, so after its first refresh a mobile session gets web token lifetimes | `backend/src/controllers/authController.js` (refresh) | Store `clientType` in the token payload and carry it through on rotation |
| ✅ B2 | `expo-notifications@55` and `expo-device@55` are installed against **Expo SDK 54** | `mobile/package.json` | `npx expo install --fix`, then run `expo-doctor` in CI |
| ✅ B3 | `POST /workouts/sessions` trusts `workoutDayId` and never checks that the user can read that task, even though a comment says it does | `backend/src/routes/workouts.js` | Reuse `canReadTask` |
| ✅ B4 | Server boots with an `undefined` `JWT_SECRET` | `backend/src/config/index.js` | Fail fast at startup if a required env var is missing |
| ✅ B5 | `connectDB()` is not awaited before `listen`, and there is no graceful shutdown | `backend/src/index.js` | Split into `app.js` (exported, testable) and `server.js` (connect, listen, SIGTERM) |
| B6 | Registration is non-atomic: the user is saved before the default lists exist | `authController.register` | Use a transaction, or idempotent "ensure default lists" on login |
| ✅ B7 | iOS ATS exception for the server's raw IP over HTTP | `mobile/app.config.ts` | Remove it now that `api.mullark.ie` serves HTTPS |
| B8 | Mobile `userInterfaceStyle: 'light'` is hard-coded even though the theme supports dark | `mobile/app.config.ts` | Change to `automatic` once dark mode is verified (Phase 4) |

### 2.2 Hard-rule violations

- ✅ **Parallel types on web.** `frontend/src/types/index.ts` (424 lines) is imported by 28 files. Move what is missing into `packages/shared/src/types.ts` and delete the file.
- ✅ **Dead fetch layer.** `frontend/src/services/api.ts` (666 lines) has **no importers** left after the Phase 0 migration. Delete it.
- **Inline DB logic in routes.** `backend/src/routes/workouts.js` (511 lines) has about 27 direct model calls and its own try/catch and 500 handling. Extract it into `workoutSessionController.js`, use `next(err)`, and add `express-validator`. `home`, `itemTemplates` and `programmes` also have no validation.
- **The `Group` model is deprecated but still referenced** by 8 controllers. Write down the cutover in `data-models.md` and remove the remaining reads.

### 2.3 Decomposition backlog (files that break the ~300-line cap)

Ordered by size and by how often each file changes. Each one should be split along the `task-form/` pattern (a provider plus small step components).

| File | Lines | Split into |
|---|---|---|
| `mobile/src/screens/HouseholdWizardScreen.tsx` | 1549 | A `household-wizard/` provider plus one component per step |
| `packages/shared/src/api.ts` | 1343 | `injectEndpoints` slices per domain (`api/tasks.ts`, `api/workouts.ts` and so on), keeping one `api` export |
| ~~`backend/src/controllers/dailyPlanController.js`~~ | 1042 | Done: split into `dailyPlanController` (plan items), `planSuggestionController`, `planTaskController`, `rolloverController` and `rolloverActionController` |
| `mobile/src/screens/CreateListWizardScreen.tsx` | 998 | Already planned in [create-list-wizard-decomposition.md](create-list-wizard-decomposition.md) |
| `mobile/src/screens/CreateTaskScreen.tsx` | 972 | Check whether it is still needed now that `task-form/` exists. It should be a thin shell. |
| `packages/shared/src/types.ts` | 965 | Domain files re-exported from `types.ts`, following the `types-workout.ts` precedent |
| `mobile/src/screens/ActiveWorkoutScreen.tsx` | 944 | A player provider plus set-logger and rest-timer components |
| ~~`backend/src/controllers/taskController.js`~~ | 874 | Done: split into `taskController` (create / read), `taskUpdateController`, `taskLifecycleController` (archive / delete), `taskTemplateController`, `taskAssignmentController` and `choreSuggestionController`, with shared helpers in `utils/taskAssignment.js` |
| `mobile/src/screens/ContactsScreen.tsx`, `DailyPlanWizard.tsx`, `TaskDetailScreen.tsx`, `ListDetailScreen.tsx`, `HomeScreen.tsx` | 590–755 | Section components and hooks |

This should not become a big-bang refactor. Split each file **when a feature next touches it**, as CLAUDE.md requires, but schedule the top 4 explicitly in Phase 3.

### 2.4 Hygiene

- Clear the **154 lint warnings**, then turn on `--max-warnings 0` in CI.
- Replace 17 uses of `any` / `as any` with real types.
- Replace `console.*` with a structured logger (pino) that attaches request ids.
- Prune merged local branches, remove the duplicate `eas.json` (one at the root, one in `mobile/`), and check whether the root `app.json` and `metro.config.js` are still used.
- Move `expo-av` (deprecated, and removed in SDK 55) to `expo-audio` / `expo-video` before the SDK upgrade.
- Replace CRA (`react-scripts` 5, unmaintained) plus CRACO with **Vite**. This is planned for Phase 5 because it unblocks fast web builds and modern dependencies.

---

## 3. Feature gaps for a production app

### 3.1 Must-have (store or legal blockers, or table stakes)

| Gap | Why |
|---|---|
| **In-app account deletion** | Required by both the App Store (guideline 5.1.1(v)) and Google Play. Not present today. |
| **Password reset flow** (email link via Resend) | Only `scripts/resetPassword.js` exists today |
| **Email verification** | Prevents typo accounts and makes invitations safer |
| **Privacy policy, terms, and a data export** | Required by the stores and by GDPR (the user is in the EU, and the app holds contacts, phone hashes and health-adjacent workout data) |
| **Secure token storage** on mobile | Tokens currently sit in AsyncStorage in plain text. Use `expo-secure-store`. |
| **Rate limiting** on auth, invitations and discovery | There is none today. Contact discovery and login are both open to enumeration and brute force. |
| **Crash and error reporting** (Sentry for mobile, web and backend) | There is none today. You would not know about a production crash. |
| **React error boundaries** on mobile and web | None exist. A single render error blanks the app. |

### 3.2 Should-have (professional polish)

- **Offline and optimistic updates**: 0 `onQueryStarted` handlers exist today. Start with task toggling, set logging and shopping-list ticks (already in TODO.md).
- **Onboarding**: [user-onboarding.md](user-onboarding.md) has not been designed yet. First-run currently drops users onto an empty home screen.
- **Accessibility**: only 4 `accessibilityLabel`s exist across 33 screens. Add labels and roles in the primitives so every screen benefits, support dynamic type, and check contrast.
- **Dark mode**, end to end (the theme already supports it).
- **Universal and App Links** for invites (AASA and assetlinks). They currently fall back to the `shelf://` scheme only.
- **OTA updates** via `expo-updates` with channels per EAS profile, so JS fixes don't need a store release.
- **Push reliability**: handle Expo receipts, prune dead tokens, and move the hourly cron to a monitored job.
- **Task reminders**: see [task-reminders.md](task-reminders.md).

### 3.3 Product backlog (already documented; sequence after hardening)

- Shopping-list enhancements, which are **high priority** ([doc](shopping-lists-enhancements.md))
- Focus v2: a session that survives closing the modal, a completion notification, breaks, and logging minutes to `executionData` ([doc](focus-pomodoro-task-type.md))
- Workout progress charts, and refining the builder and player flow (TODO.md)
- Trainer portal: signup, Stripe subscriptions, client compliance dashboard ([doc](../features/trainer-portal.md))
- Suggestion endpoint consolidation ([doc](suggestion-endpoint-consolidation.md))

---

## 4. Roadmap

The plan assumes one developer with AI assistance, and keeps the holiday week light. Each phase ends with a merged PR and a release.

### Phase 0: Stabilise and land work in progress (week of 23 Nov)
- [ ] Review and merge `feat/trainer-portal`, then `feat/shelf-ux-focus-timer` (rebase onto master)
- [x] Fix B1–B5 and B7, including the Expo SDK mismatch (B2). Also fixed: task read and update checks ignored List membership (now `utils/taskAccess.js`).
- [x] Delete the web `types/` and `services/api.ts` (pulled forward from Phase 3)
- [ ] **CI on GitHub Actions**: install, lint, type-check, `npm test`, backend jest and `expo-doctor` on every PR, with branch protection on `master`
- [ ] Prune stale branches

### Phase 1: Security and account lifecycle (week of 30 Nov)
- [ ] `express-rate-limit` on `/auth/*`, `/users/discover`, `/users/search` and `/invitations`
- [ ] `express.json({ limit })`, validators for the 4 unvalidated route files, and env validation at boot (zod or envalid)
- [ ] Mobile tokens move to SecureStore, with a migration from AsyncStorage
- [ ] Hash refresh tokens at rest
- [ ] Password reset, email verification, and **account deletion** (cascading over lists, tasks, completions, invitations and push tokens), each with the full endpoint chain and docs
- [ ] Authorization audit: a supertest suite asserting a 403 for a non-member on every `:id` route

### Phase 2: Observability and operations (week of 7 Dec)
- [ ] Structured logs with pino and request ids; Sentry on all three apps with source maps uploaded from EAS and the web build
- [ ] Deep health check that includes the DB, plus uptime monitoring
- [ ] **Automated deploys**: a GitHub Action that deploys the backend and web on a tag (replacing manual SSH into `deploy.sh`), plus a staging environment
- [ ] MongoDB Atlas backups, with a restore drill written up in `server-setup.md`
- [ ] A proper migration runner (`migrate-mongo`) to replace the ad-hoc `node src/migrations/*.js` scripts
- [ ] EAS: `expo-updates` channels, `production` and `preview` env wiring, and removing the hard-coded dev LAN IP from `env.ts`

### Phase 3: Code health (week of 14 Dec)
- [ ] Extract the workouts router into a controller
- [ ] Split the top 4 oversized files: `HouseholdWizardScreen`, `api.ts` (via `injectEndpoints`), ~~`dailyPlanController`~~ (done), `ActiveWorkoutScreen`
- [ ] Clear the lint warnings and set `--max-warnings 0`
- [ ] Backend controller integration tests with `mongodb-memory-server`, aiming for 70% coverage of controllers

### Phase 4: UX polish, light (holiday week of 21 Dec)
- [ ] Error boundaries plus empty, loading and error states built from the primitives
- [ ] An accessibility pass on the primitives, dark mode, and `userInterfaceStyle: automatic`
- [ ] Optimistic updates for task toggling, shopping ticks and set logging

### Phase 5: Launch readiness (week of 4 Jan)
- [ ] Onboarding (a 3-screen intro, then "create your first list"); privacy policy, terms and data export
- [ ] Universal and App Links for invites
- [ ] Migrate the web app from CRA to Vite
- [ ] E2E smoke tests: Maestro on mobile (login, add task, complete, shopping tick) and Playwright on web, run in CI on `preview` builds
- [ ] App Store and Play listings, and a TestFlight beta with real users
- [ ] Then resume the product backlog (§3.3), starting with shopping lists

---

## 5. Definition of "production standard"

These are the exit criteria. Every item should be checked before a public store launch.

- [ ] CI is green and required on `master`; there are 0 lint warnings
- [ ] No file over 500 lines; the top offenders have been split
- [ ] Controller integration tests exist for auth, tasks, lists, daily-plan and workouts
- [ ] Sentry is live on all three apps, with alerting set up
- [ ] Deploys run automatically to staging and production, and a backup restore has been tested
- [ ] Rate limiting, secure token storage and env validation are in place
- [ ] Account deletion, password reset, email verification, a privacy policy and a data export all ship
- [ ] Accessibility labels exist on every interactive primitive, and dark mode is verified
- [ ] E2E smoke tests pass against the preview build
