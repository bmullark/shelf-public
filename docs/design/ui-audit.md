# Mobile UI Audit & Component-Library Consolidation

> Working document for the effort to consolidate the mobile UI into the shared,
> themeable, tested component library (`@indy-kitty/theme` + `@indy-kitty/ui-primitives`).
> This is the checklist the migration phases work against. See also
> [Design System & Theme](./theme.md) and [Component Library](./component-library.md).

_Baseline captured: 2026-06-05 (start of consolidation work)._

> **Scope note (2026-08):** the consolidation now extends to the **web** frontend.
> `@indy-kitty/theme` is web-safe (pure React context + plain-value tokens) and the
> [Web Workout Builder](../future/web-workout-builder.md) is the first planned web
> adopter — it mounts `ThemeProvider` at the web root and bridges tokens to CSS
> custom properties so CSS Modules match mobile. The RN `ui-primitives` remain
> mobile-only (they require `react-native-web` to run on web, which is out of scope).

---

## 1. Why this work exists

The shared library already exists but is **half-adopted**, so the app carries two
visual languages at once. Measured baseline:

| Signal | Finding |
|---|---|
| Token adoption | `@indy-kitty/theme` imported in **46 / ~50** mobile files — strong |
| Primitive adoption | `@indy-kitty/ui-primitives` imported in only **7** files |
| `Modal` primitive | used in **0** screens, despite **16** files hand-rolling raw RN `<Modal>` |
| `Input` primitive | used in **1** file, despite **20** files using raw `TextInput` |
| Colour drift | **124** `no-color-literals` lint warnings in mobile; ~**63** are a legacy Chakra blue/grey palette fighting the purple tokens |
| Bespoke styling | **40** separate `StyleSheet.create` blocks |
| God-screens | 7 screens over 1,000 lines (max 2,146) |
| Safety net | **0** tests in `mobile` and the packages before this work |
| Hidden gap | `mobile` had **no `lint` / `type-check` script** — silently exempt from the gates CLAUDE.md mandates |

**Decision (locked):** Purple is the canonical default palette. The library must
stay **themeable** — a second app can supply a different palette via
`createTheme()` / `ThemeProvider`.

---

## 2. Colour reconciliation map

Purple wins. Legacy **Chakra-UI** blue/grey defaults are remapped to tokens. The
**workout accent gradients are intentional** (`theme.md`: "vibrant accent colours")
and are promoted to named accent tokens rather than flattened to purple.

### 2a. Legacy palette → token (remap)

| Legacy hex | Count | Origin | → Token |
|---|---|---|---|
| `#667eea` | 16 | Chakra indigo (old primary) | `colors.primary[600]` (lighter uses → `primary[400]`) |
| `#718096` | 13 | Chakra gray.500 | `colors.text.tertiary` |
| `#1a202c` | 11 | Chakra gray.900 (headings) | `colors.text.primary` (on light surfaces → `text.inverse`) |
| `#4a5568` | 7 | Chakra gray.600 (body) | `colors.text.secondary` |
| `#e2e8f0` | 11 | Chakra gray.200 (borders) | `colors.border.medium` |
| `#f7fafc` | 5 | Chakra gray.50 (light bg) | `colors.neutral[100]` |
| `#e5e7eb` | 3 | gray.200 | `colors.border.light` |
| `#e0e0e0`/`#f0f0f0`/`#f5f5f5` | 1 each | generic greys | `colors.neutral[200]` / `border.light` |
| `#e53e3e` | 1 | red.500 | `colors.error` |
| `#fed7d7` | 1 | red.100 | error surface (token `error` @ low opacity) |
| `#feebc8` | 1 | orange.100 | warning surface |
| `#c6f6d5` | 1 | green.100 | success surface |
| `#ffffff` (22), `#fff` (1) | — | white | context: text on accent → new `colors.text.onAccent`; surfaces → `neutral[100]` |
| `#000` (5) | — | black | shadow only → `shadows.*` tokens (never inline) |
| `#666` / `#333` | 1 each | greys | `text.tertiary` / `text.secondary` |

### 2b. Workout accents → **new accent tokens** (keep, do not flatten)

These live in `WorkoutHistoryScreen` (33), `ExerciseLogging` (29), `ExerciseCard`
(23), `RestTimer` (10). Add a semantic `colors.accent` group in `tokens.ts`:

| Hex | Role | Proposed token |
|---|---|---|
| `#11998e` → `#38ef7d` | teal→green success gradient | `colors.accent.successGradient` |
| `#f97316` | energy / active orange | `colors.accent.energy` |
| `#06b6d4` | info cyan | `colors.accent.info` |
| `#f093fb` | highlight pink | `colors.accent.highlight` |
| `#ec4899` | = existing `colors.error` value | `colors.error` |
| `#8b5cf6` / `#7c3aed` | already token values | `colors.primary[500]` / `[600]` |

### 2c. Known token bug

`LoginScreen.tsx:107` reads `theme.typography.fontFamily.mono`, which **does not
exist** (only `regular`/`medium`/`semibold`/`bold`/`extrabold`/`black`). This is
the single mobile type-check error. Fix in Phase 1 (add `mono` or correct the call).

---

## 3. Primitive inventory & gaps

### Exists today (`packages/ui-primitives`)
`Button`, `Card`, `Checkbox`, `Input`, `Modal`, `Accordion`.

**Internal token leaks to fix (themeability blockers):**
- `Button` hardcodes `#f44336` / `#d32f2f` (danger) and `#1e1b4b` (text) → tokens.
- `Modal` hardcodes overlay `rgba(0,0,0,0.5)` → new `colors.background.scrim`.
- `ThemeProvider` does a **shallow** merge → switch to deep merge + `createTheme()`.

### To add (Phase 2) — each presentational, token-only, with a test
| Primitive | Replaces / consolidates |
|---|---|
| `ScreenHeader` | 4+ bespoke header blocks |
| `EmptyState` | scattered empty views (mirrors web `EmptyState`) |
| `BottomSheet` | several slide-up modals |
| `SelectModal` / `PickerList` | ~6 inline modals in `CreateTaskScreen`, `AssigneePickerModal`, `CategoryTaskPicker` |
| ~~`FormField`~~ | _Dropped — `Input` already provides `label` + `error`; raw `TextInput`s migrate straight to `Input`._ |
| `Badge` / `Chip` | state badges, list chips |
| `SegmentedControl` | repeated type/recurrence selectors |
| `ListRow` / `SettingRow` | Settings / More / Notification rows |
| `Fab` (+ `FabMenu`) | HomeScreen inline FAB + menu modal |
| `IconButton`, `SectionHeader`, `Divider` | small repeated bits |
| `Wizard` scaffold | step nav reimplemented in 3 screens (Phase 4) |

### Promote app → library
`mobile/src/components/UserAvatar.tsx` and `MemberAvatars.tsx` are already generic
and theme-driven → move into `ui-primitives`.

**Hard boundary:** library components take data via props/callbacks only. No Redux,
navigation, API hooks, or domain types — that is what keeps them portable to app #2.

---

## 4. God-screen decomposition targets (Phase 4)

**Pattern to follow** (established by `task-form/`): lift the shared/multi-step
state into a **Context + `useReducer` provider** (`TaskFormProvider` +
`useTaskForm`); extract each step/section into its own component that reads from
that hook with **~0 props**; the screen becomes a thin shell (provider + header +
step switch). Do **not** hoist a pile of `useState` into the screen and drill the
values/setters down — that just relocates the god-object. See the
State-management rule in `CLAUDE.md`.

| Screen | Lines | Status / extract to |
|---|---|---|
| ~~`CreateTaskScreen`~~ **done** | ~~2,313~~ → 77 | State in `components/task-form/TaskFormProvider` (Context + `useReducer`, pure state/payload in `taskFormState.ts`); steps consume `useTaskForm()`; pickers are `task-form/sheets/*` on `SelectModal` / `BottomSheet` / `ListPickerModal`; fields from the [form kit](./component-library.md#form-kit-mobile). |
| `HouseholdWizardScreen` | 1,549 | reuse `Wizard` scaffold + the task-form Context/reducer pattern |
| ~~`HomeScreen`~~ **done** | ~~1,575~~ → ~~594~~ → 309 | Split into `mobile/src/components/home/*` + hooks — see note below |
| ~~`DailyPlanWizard`~~ **done** | ~~674~~ → 205 | Rollover review, quick add and header/footer extracted to `mobile/src/components/daily-plan/*` (recurring-events change) |
| ~~`ListDetailScreen`~~ **done** | ~~632~~ → 156 | Header, members sheet, task row/sections, events section + pure grouping helpers in `mobile/src/components/list-detail/*` (recurring-events change) |
| ~~`TaskDetailScreen`~~ **done** | ~~1,313~~ → 662 | Read-only detail + actions only; the legacy inline edit form was removed — editing now opens `CreateTaskScreen` in edit mode. |
| `WorkoutBuilderScreen` | 1,119 | exercise editor rows + `SelectModal`; lift builder state to a Context/reducer provider |
| ~~`CreateListWizardScreen`~~ **done** | ~~1,101~~ → 73 | `components/list-form/` (`ListFormProvider` + `listFormReducer`), three steps on the form kit; `CreateListScreen` removed (Group detail uses the same flow). |
| `ActiveWorkoutScreen` | 1,026 | already partly componentised (`components/workout/*`) |

### `HomeScreen` decomposition — done

`mobile/src/screens/HomeScreen.tsx` (1,575 → 594 lines) was split into small,
presentational components under `mobile/src/components/home/`. HomeScreen is now a
thin controller: data hooks, local state, handlers, date navigation, swipe gesture
and deep-link effects, composing the pieces below (each takes data via props /
callbacks — no Redux, API hooks or navigation inside them):

| Component | Responsibility |
|---|---|
| `HomeHeader` | Date nav (prev/next/today) + notification bell with unread badge |
| `TodayPlanSection` | "Today's plan" container; the screen composes `DayScheduleList`, `PlanPrompt`, `PlanItemsList` and `PlannedFromWeekSection` into it (Dec 2026, replaced `ShelfSection`) |
| `PinnedListsSection` | Pinned lists grouped by type into accordions, with add-item / task-toggle |
| `HomeFabMenu` | + button that fans out four round options (`FabBubble`); owns its own open state |
| `AddItemToListModal` | Add-item-to-list modal |
| `TaskDetailModal` | Job-details modal (incl. `formatDeadline`). Note: currently unreachable — `selectedTask` is never set — kept wired to preserve prior behaviour. |

**Second pass (recurring-events change, 594 → 309):** controller logic moved into
hooks — `useDayNavigation` (viewed day + swipe gesture), `useShelfCompletion`
(optimistic complete/un-complete), `usePinnedListActions` (pinned-list toggle +
quick-add), `useOpenTask` (routes events → EventDetail, workouts → WorkoutDay, else
TaskDetail) — and the "Plan your week" card became `PlanYourWeekCard`. The day's
recurring events render via `components/events/DayScheduleSection` and
`EventPrepSection`. **Third pass (simple Today, Dec 2026):** Home keeps only the
plan-your-week prompt, Today's plan (events as rows) and pinned lists. Weekly
targets and prep moved to `WeekOverviewScreen`, and chore suggestions to the daily
wizard; see [simple-today-and-list-model](../future/simple-today-and-list-model.md).

---

## 5. Tooling baseline established (Phase 0 — done)

- **Test harness:** `jest-expo` + `@testing-library/react-native` in `mobile`,
  `packages/theme`, `packages/ui-primitives`. Each has `babel.config.js` +
  `jest.config.js` (with `transformIgnorePatterns` whitelisting the raw-TS
  `@indy-kitty/*` workspace packages and `lucide-react-native`). Smoke test
  (`Button`) green.
- **Lint guardrail:** shared `.eslintrc.rn.js` at repo root; thin per-workspace
  `.eslintrc.js`. `react-native/no-color-literals` runs as **`warn`** during
  migration and is **ratcheted to `error`** at the end of Phase 3 (erroring now,
  with 124 literals, would make the mandated `npm run lint` gate unusable).
- **Scripts:** `lint` / `type-check` / `test` added to `mobile` and both packages;
  root `test` runner made CI-safe (`CI=true`, `--passWithNoTests`).

---

## 6. Exit criteria per phase

- **P1:** 0 legacy-palette literals in tokens/primitives; `createTheme()` deep-merge works (tested); `fontFamily.mono` bug gone; token snapshot + theming-override tests pass.
- **P2:** all listed primitives exist with tests + migrated into top call-sites; avatars promoted.
- **P3:** raw `TextInput`/`Modal`/bespoke buttons/headers replaced screen-by-screen; `no-color-literals` flipped to `error` and clean.
  - **P3a (safe, done):** inline modal backdrops unified to `colors.background.scrim` across 8 screens/components; `EmptyState` adopted in `ListsByTypeScreen` as the reference pattern. Literals 124 → 114, mobile type-check clean. Rule stays `warn`.
  - **P3b (verified, pending):** the remaining 114 literals are the theme-unaware **light islands** (workout cluster ~80) and **static `StyleSheet` blocks inside the god-screens** (HomeScreen/CreateTask/WorkoutBuilder/TaskDetail). These need a light→dark visual migration verified in-app, and the god-screen ones are better done during Phase 4 decomposition (which restructures those styles anyway). Flip `no-color-literals` to `error` at the end of P3b.
- **P4:** no screen over ~400 lines; extracted components tested.
- **P5:** packages build + version + peer-deps + README usage docs; `component-library.md` written.
