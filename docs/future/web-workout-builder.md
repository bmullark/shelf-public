# Web Workout Builder — Implementation Plan

> Status: **Phases 0–3 done** — the web workout builder ships. The mobile builder
> now shares the same canonical `buildWorkoutPayload` mapping (see follow-ups for
> remaining mobile decomposition + entry-point work).
> Priority: **high** — the workout builder is the trainer-facing entry point to the
> product (trainers build programmes on web; their clients complete them on mobile
> and stay for day-to-day planning).

**Progress**
- ✅ **Phase 0** — web store consolidated onto `@indy-kitty/shared`; CRACO added
  (`frontend/craco.config.js`) so CRA transpiles the raw-TS workspace packages; all
  legacy `services/api` consumers repointed to shared. Web build compiles again.
- ✅ **Phase 1** — `ThemeProvider` mounted at the web root; `frontend/src/theme/`
  holds a pure `themeToCssVars(theme)` bridge (unit-tested) applied to `:root` by
  `ThemeController`'s `onThemeChange` (see [theming](../design/theming.md)); Orbitron `@font-face` bundled from `src/theme/fonts/`.
  Note: a single `@types/react@18` is pinned via `frontend/tsconfig.json` `paths`
  to avoid the hoisted v19 skew (this also let stale lucide-react `@ts-expect-error`
  suppressions be removed).
- ✅ **Phase 2** — `frontend/src/components/WorkoutBuilder/` built bottom-up as
  small theme-driven components (`fields/`, `SupersetBadge`, `AddExerciseButton`,
  `ExerciseRow`, `WorkoutSection`, `WorkoutTypeSelector`, `ModalShell`, `Button`,
  `ExercisePickerModal`, `ExerciseEditorModal`) composed by a thin `WorkoutBuilder`
  page. State lives in the `useWorkoutBuilder` hook; the pure, unit-tested
  `buildWorkoutPayload` maps to the canonical player `metadata.workout`.
- ✅ **Phase 3** — route `/workouts/new` (`App.tsx`) + "Build workout" CTA in
  `WorkoutListView` (header and empty state).
- Test-infra hardening (in `craco.config.js`): un-ignore RTK's ESM dep
  `@standard-schema/utils` for Jest, and dedupe React across the workspace in both
  webpack and Jest to avoid "two copies of React".

The mobile app has a builder (`mobile/src/screens/WorkoutBuilderScreen.tsx`); the
web app has workout **viewers** but no builder. This plan brings the builder to web
using the mobile design language, reusing the shared data layer and theme — **not**
`react-native-web`.

---

## Design decisions (locked)

- **Reuse via theme tokens, build web-native.** Adopt `@indy-kitty/theme` on web
  (its `ThemeProvider`/tokens are pure React + plain values — no RN import) and
  build the builder as React web components with **CSS Modules**, matching the
  existing web workout components. Do **not** add `react-native-web`; do **not**
  reuse the RN `ui-primitives`.
- **Shared data layer.** Use `@indy-kitty/shared` RTK hooks (per CLAUDE.md, API
  hooks live only in `packages/shared/src/api.ts`). All hooks the builder needs
  already exist: `useGetExercisesQuery`, `useCreateExerciseMutation`,
  `useCreateListMutation`, `useCreateTaskMutation`.
- **Small, composable components — no monolith.** The mobile builder is a
  **1119-line single file**; the web build must **not** repeat that. Build
  bottom-up: small single-purpose components → composed into sections → composed
  into the builder page. Soft cap ~300 lines/file (CLAUDE.md hard rule).

---

## Phase 0 — Wire the shared API into the web store (prerequisite)

The web store (`frontend/src/app/store.ts`) currently registers only the legacy
`frontend/src/services/api.ts` slice. Both it and `@indy-kitty/shared` hardcode
`reducerPath: 'api'`, so the shared workout hooks already used by
`WorkoutListView` / `WorkoutDayDetail` / `ActiveWorkout` / `WorkoutHistory` are
**not functional** until the store is consolidated.

**Recommended:** make the store use the `api` instance from `@indy-kitty/shared` as
the single api slice (register its `reducer` + `middleware`), and migrate the
legacy hook imports the builder path depends on. This is the CLAUDE.md-compliant
direction and unblocks the existing viewers too.

Verify the existing workout viewers start working end-to-end once wired.

_(Alternative, discouraged: give each api a distinct `reducerPath` and register
both — violates the "no parallel fetch layers" rule; only a stopgap.)_

---

## Phase 1 — Theme adoption on web

1. Mount `ThemeProvider` from `@indy-kitty/theme` at the web root
   (`frontend/src/index.tsx` / `frontend/src/app/App.tsx`).
2. Add a small `themeToCssVars(theme)` helper (new
   `frontend/src/theme/themeToCssVars.ts`) that writes tokens to `:root` CSS custom
   properties — `--color-primary-600`, `--space-lg`, `--radius-md`, etc. CSS Modules
   then consume `var(--…)`, matching mobile exactly and enabling future re-themes.
3. Add Orbitron `@font-face` on web (font files already ship in mobile assets).

This is the first web adopter of the shared theme — keep the bridge tiny and reused.

---

## Phase 2 — Builder components (bottom-up)

New `frontend/src/components/WorkoutBuilder/`. Build the **small pieces first**,
then compose. Each is its own file + `.module.css`:

**Leaf components (small, reusable):**
- `NumberField` / `TextField` wrappers (label + input, theme-driven) — reuse
  existing form styles where present.
- `ExerciseRow` — one exercise line: name, params summary, superset badge, edit /
  superset-toggle / remove actions. Reuse `ExerciseCard` for preview where it fits.
- `SupersetBadge`, `AddExerciseButton` (dashed CTA).

**Composed components (medium):**
- `WorkoutSection` — a warmup/main/cooldown section: title + `ExerciseRow` list +
  `AddExerciseButton`.
- `ExercisePickerModal` — search/list from `useGetExercisesQuery`, plus create-new
  via `useCreateExerciseMutation`. Reuse the existing web modal pattern
  (`ListSettingsModal` / `SelectionAccordion`).
- `ExerciseEditorModal` — sets / reps / rest / RPE / duration (circuit) / notes.
- `WorkoutTypeSelector` — standard | circuit, with circuit settings (rounds, rest).

**Page (thin orchestrator):**
- `WorkoutBuilder` — owns form state, composes the above, and submits. Keep it lean
  by pushing logic into hooks/helpers below.

**Logic (pure, unit-tested — no JSX):**
- `useWorkoutBuilderState` (or a reducer) — sections, add/remove/update exercise,
  superset grouping. Ported from the mobile handlers but framework-agnostic.
- `buildWorkoutPayload(state)` in `frontend/src/components/WorkoutBuilder/buildWorkoutPayload.ts`
  — pure function mapping builder state → `createList` + per-exercise `createTask`
  payloads with `metadata.workout`. **Unit-test this.**

**Submit flow:** `useCreateListMutation({ name, type: 'workout' })` → for each
exercise `useCreateTaskMutation` with `metadata.workout`.

### Metadata shape — resolved

Both builders now share **one** `metadata.workout` mapping —
`buildWorkoutPayload` in `packages/shared/src/workout-builder.ts` — targeting the
canonical player shape (`setGroup` letters, `restSeconds`, `reps` string,
`notes[]`, `type: 'exercise'` for the main section). See
[workout.md → single canonical shape](../features/workout.md#metadataworkout--single-canonical-shape-resolved).

---

## Phase 3 — Routing & entry point

- Add `path="workouts/new"` → `<WorkoutBuilder />` in `frontend/src/app/App.tsx`
  (under the protected routes, next to the other `workouts/*` routes).
- Add a prominent **"Build workout"** CTA in `WorkoutListView` (trainer-first
  framing). Optionally a top-level nav entry.

---

## Gates & tests (CLAUDE.md)

- `npm run lint` + `npm run type-check` clean.
- Unit tests: `buildWorkoutPayload` (mapping + superset grouping + circuit fields),
  and the builder-state hook/reducer transitions.
- Docs: update `docs/features/workout.md` (flip web builder to ✅) and
  `docs/architecture/monorepo.md` (web now partly on shared) when this ships; update
  `docs/architecture/api-reference.md` only if any endpoint shape changes.

## Verification (end-to-end)

1. `cd backend && npm run dev`, then `npm run web`; log in.
2. Go to `/workouts/new`, add name + exercises across warmup/main/cooldown, set a
   superset, save.
3. Confirm a `List(type: workout)` and one exercise `Task` per row are created.
4. Open the new programme via `WorkoutListView → WorkoutDayDetail → ActiveWorkout`
   and log a set — confirm params (sets/reps/rest) render and the session plays.
5. Confirm the UI colours/spacing/fonts match mobile (theme tokens applied).

## Follow-ups (separate tickets)
- ✅ **Done** — `mobile/src/screens/WorkoutBuilderScreen.tsx` decomposed into
  `mobile/src/components/workout/builder/` (`WorkoutMetaFields`, `SectionEditor`,
  `BuilderExerciseRow`, `ExercisePicker`, `ExerciseEditorModal`, `WorkoutTypeModal`,
  `useWorkoutBuilder`); the screen is now a ~290-line orchestrator and `handleSave`
  maps through the shared `buildWorkoutPayload`. The mobile `ExercisePicker` adds
  search + equipment filtering (equipment parsed from the seeded template
  `description`).
- Trainer portal: assign a built programme to a client or group; compliance view.

> **Superseded for trainers (2026-11):** the drag-and-drop programme builder in the
> [Trainer Portal](../features/trainer-portal.md) (`/programmes/:listId`) creates the
> programme → session → exercise hierarchy correctly on web, edits existing
> programmes, and supports supersets and swaps. The `/workouts/new` builder below is
> the older single-session flow.

## Web UI audit backlog (from the 2026 workout-builder audit)

The mobile builder was reworked to the correct **programme → day (plan) →
exercise** hierarchy and given a "save as individual plan / add to programme"
affordance (see `packages/shared/src/workout-builder.ts` `buildWorkoutDayPayload`
and the mobile create flow). The web side still needs a matching pass — tracked
here, out of scope for the mobile audit:

- **Web create saves flat.** The web `WorkoutBuilder` page still creates a
  `List` + exercise `Task`s directly (no intermediate workout-day parent), so
  web-created workouts hit the same "each exercise is its own workout" bug the
  mobile fix resolved. Port the day-layer insertion + programme picker to web.
- **Clicking a plan on web redirects to the homepage** instead of opening the
  plan/day — audit and fix the web workout list → day navigation.
- **Broader web workout-UI overhaul/audit** — bring the web viewers/builder to
  parity with the reworked mobile flows (muscle-group filter, contrast fixes,
  superset building, themed confirmations).

## Second mobile audit round (2026-08) — done + remaining

Terminology is now **Programme → Session → Exercise** (see the
`project_workout_hierarchy_naming` memory). Shipped on mobile:

- Fixed the **primary create path** (`CreateListWizardScreen.handleCreateWorkout`)
  — it still saved exercises flat on the List, so each rendered as its own
  session; it now builds the session (day) parent + exercise children like
  `WorkoutBuilderScreen`. (Phase 3 had only fixed the secondary path.)
- Fixed the **400 on editing a session** — the builder emitted `type: ""` for
  exercises with no template ref, which the backend `isMongoId` validator
  rejected. Empty `type` is now omitted.
- **Muscle group is a multi-value array** (`metadata.workout.muscleGroups`);
  picker filters match any group; legacy singular field still read + backfilled.
- **Soft-delete (archive)** for programmes + sessions
  (`PATCH /lists|tasks/:id/archive`, `archivedAt`), preserving completion history.
- **Session-vs-programme create wizard** (`WorkoutSetupChoice`) + "Add session"
  on the programme page; programmes flagged `settings.workout.kind='programme'`.

Remaining mobile refinements (not yet built):

- **"Add existing session" into a programme** — currently "Add session" only
  builds a new one. Add a "start from an existing session" option that copies an
  existing session's exercises into a new day of the programme.
- **Specify N sessions up front** — the wizard creates an empty programme and
  accrues sessions organically instead of pre-committing a day count; revisit if
  the fixed-count flow is preferred.
- **View/restore archived programmes & sessions UI** — the backend supports
  `{ archived: false }` restore; there's no UI to view/restore archived items yet.
- **Rebuild a session from completed exercise ids** — the data is retained
  (archived, not deleted) to enable this later.
- **Web parity** for all of the above (the web create path still saves flat).
