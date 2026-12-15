# CLAUDE.md

## What this is
Personal/collaborative task management app. Web (React 18) + mobile (React Native/Expo) + Node.js/Express/MongoDB backend. npm workspaces monorepo.

Full documentation: [`docs/README.md`](docs/README.md)

---

## Hard rules — never violate

- **Types:** `packages/shared/src/types.ts` only. Never define types inline or in platform packages.
- **API hooks:** `packages/shared/src/api.ts` only. No parallel fetch layers.
- **List colours:** numeric index (ref `backend/src/config/listColors.js`). Never hex strings.
- **Group vs List:** `Group` = named collection of people (household, friends, organisation). `List` = content container with tasks. They are distinct. A Group will scope multiple Lists — `List→Group` association is a planned backend feature (see TODO in `GroupDetailScreen`). Do not collapse them.
- **New endpoint:** requires model → shared type → controller → route → RTK hook → `docs/architecture/api-reference.md` update.
- **Every non-tweak change:** must pass `npm run lint` + `npm run type-check` + include unit tests + update relevant `docs/` file.
- **Component size & composition:** no file should grow large (soft cap ~300 lines; treat ~500+ as a defect). Build UIs bottom-up — small single-purpose components → composed into medium ones → composed into screens/pages. Never write a monolithic screen. When you touch a file that already violates this (e.g. `mobile/src/screens/WorkoutBuilderScreen.tsx`), split it into smaller reusable pieces as part of the change — do **not** add to it and leave it oversized. Reusable UI belongs in a components dir, not inlined.
- **State management & no prop-drilling:** server/auth state → RTK Query + Redux (`packages/shared/src/api.ts`, `authSlice.ts`). Transient UI/form drafts → local `useState`, or a **Context + `useReducer` provider** when the state is shared across a multi-step flow or several sibling components. Never lift a big pile of `useState` into a screen and drill the values + setters down as props — that is the anti-pattern that produces 20-prop components. Extracted step/section components should read from context via a `useX()` hook, not receive the whole form as props. Reference implementation: `mobile/src/components/task-form/` (`TaskFormProvider` + `useTaskForm`, consumed by `TaskBasicsStep`/`TaskDetailsStep`/`TaskPreviewStep` with ~0 props).
- **Theme tokens only:** colours come from role tokens (`theme.roles.*` on mobile, `var(--accent)`, `var(--surface)`… on web); corners, borders and control sizes from `theme.shape.*` / `var(--radius-card)`, `var(--border-width)`… Never a hex/rgba/named colour or a hardcoded border width in a component. Web UI is built from `frontend/src/components/ui`; mobile from `@indy-kitty/ui-primitives`. New looks are presets in `packages/theme/src/presets.ts`. See `docs/design/theming.md`.
- **UX map stays current:** any change that adds, removes or re-links a screen/route, or changes which API endpoints a screen calls, must run `npm run ux-map` and commit the regenerated `docs/ux/screen-map.md` + `docs/ux/ux-map.json`. A new screen also needs its one-line purpose in `docs/ux/purposes.json` (the generator fails without it). When you fix an audit finding in `docs/ux/README.md`, delete its row. `npm run ux-map -- --check` must pass.
- **Never push or merge to `master`.** Always work on a feature branch and push there; open a PR and let a human merge. Never `git push` to `master` and never merge into `master`.

---

## Canonical file locations

| What | Where |
|---|---|
| All types | `packages/shared/src/types.ts` |
| Workout types | `packages/shared/src/types-workout.ts` |
| RTK Query endpoints | `packages/shared/src/api.ts` |
| Auth Redux state | `packages/shared/src/authSlice.ts` |
| List colour palette | `backend/src/config/listColors.js` (index) · colours from the theme (`theme.colors.list`) |
| Theme roles, shape, presets | `packages/theme/src/roles.ts`, `presets.ts` · web vars: `frontend/src/theme/themeToCssVars.ts` · guide: `docs/design/theming.md` |
| Web UI kit | `frontend/src/components/ui` (Button, Card, Chip, Field, Modal…) · live gallery: `/theme-lab` |
| List template config | `backend/src/config/listTemplates.js` |
| Backend entry | `backend/src/index.js` |
| Mobile navigation | `mobile/src/navigation/AppNavigator.tsx` (outer stack) · `mobile/src/navigation/TabNavigator.tsx` (Today/Lists/Calendar/More tabs; People is in More) |
| Task create/edit form | `mobile/src/components/task-form/` (`TaskFormProvider` + `useTaskForm`; `CreateTaskScreen` is a thin shell over it) |
| Screen → links/endpoints map | `docs/ux/screen-map.md` (generated; read this before opening screen files to learn what a screen calls) · flows + audit: `docs/ux/README.md` |

---

## Commands

```bash
npm install && npm install --workspace=mobile --legacy-peer-deps
npm run web                   # frontend :3000
cd backend && npm run dev     # API :5000
npm run mobile:start          # Expo
npm run lint
npm run type-check
npm run ux-map                # regenerate docs/ux screen map (add -- --check to verify)
cd backend && node src/scripts/seedItemTemplates.js
cd backend && node src/scripts/seed-exercise-bank.js
```

---

## Architecture (terse)

Three-tier: `ItemTemplate` → `Task` (with `metadata` overrides + `templateRef`) → `TaskCompletion` (with `executionData` for per-set logging).

`List.type` enum: `standard | shopping | workout | project | event | household | hobby | guests` (`learning` is legacy, folded into `hobby`)  
`Task.state` enum: `todo | in_progress | done`  
`Task.recurrence` enum: `daily | every-other-day | weekly | bi-weekly | monthly | quarterly | bi-annually | annually`

---

## What NOT to do (without being asked)

- Rename or restructure files beyond scope
- Add handling for impossible error cases
- Create helpers for one-off operations
- Add comments explaining what code does
- Touch deployment config
- Push to any remote
- Write to `ai/` directory (archive only)

---

## Prompt context block (paste at session start)

```
Monorepo: packages/shared (types + RTK API), backend (Express/Mongoose), frontend (React 18), mobile (Expo).
Rules: types in packages/shared/src/types.ts · API hooks in packages/shared/src/api.ts · colours/shape via theme roles only (theme.roles / var(--role)), web UI from components/ui · list colours = numeric index · Group = people container, List = content container (distinct concepts) · small composable components, no monolithic files (~300-line soft cap) · shared/multi-step state via Context + useReducer provider (never prop-drill a pile of useState) · every change needs lint+typecheck+tests+docs unless prompt says "tweak" · screen/route/endpoint changes → `npm run ux-map` (map: docs/ux/screen-map.md).
```
