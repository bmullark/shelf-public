# Development Standards & Conventions

## Core Principles

1. **Single source of truth.** Types in `packages/shared/src/types.ts`, colours in `backend/src/config/listColors.js`, API hooks in `packages/shared/src/api.ts`. Never duplicate.

2. **Don't write code you don't need.** No error handling for impossible cases, no abstractions for one use, no comments explaining what well-named code already says.

3. **Every non-trivial change ships with tests.** Bug fixes that touch tested code update the test. New logic includes a unit test.

4. **Linting and type-checking are not optional.** CI must pass both before merge.

---

## Branching

```
master          ← always deployable
feature/<name>  ← new feature work
fix/<name>      ← bug fixes
chore/<name>    ← dependency updates, config, tooling
```

Merge via pull request. Squash commits. Write a meaningful PR description with a test plan.

---

## Commit Messages

```
<type>: <short description>

<optional body explaining why, not what>
```

Types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`

Examples:
```
feat: add workout session personal record tracking
fix: correct rest timer pause behaviour on Android
chore: upgrade expo-notifications to 0.28
```

---

## TypeScript Standards

- **Strict mode** — `tsconfig.json` has `"strict": true`. Do not disable checks.
- **No `any`** — use `unknown` and narrow, or define a proper type in `packages/shared/src/types.ts`
- **Interfaces for object shapes** — `interface Task {}` not `type Task = {}`
- **Named exports everywhere** — no default exports in shared or library code; React components can use default exports following the existing file pattern
- **No implicit returns on async functions** — always declare the return type

---

## Backend Conventions

- **Controllers are thin.** Validate input in middleware (`backend/src/middleware/validate.js`), run business logic in the controller, keep routes to just `router.get('/path', auth, controller)`.
- **Mongoose virtuals are fine; raw `.aggregate()` should be documented.** If you write a complex aggregation, add a comment explaining the pipeline stages.
- **Always use `lean()` for read-only queries** — skips Mongoose document overhead.
- **Return consistent error shapes.** Use the `errorHandler` middleware; throw structured errors from controllers.

---

## Frontend Conventions

### File structure

```
frontend/src/components/<ComponentName>/
├── <ComponentName>.tsx     ← implementation
└── index.ts                ← barrel: export { ComponentName } from './<ComponentName>'
```

Screens / pages follow the same pattern under `pages/`.

### RTK Query

- All API endpoints are in `packages/shared/src/api.ts` — do not add fetch calls elsewhere.
- Use `useQuery` for reads, `useMutation` for writes.
- Handle loading, error, and empty states explicitly — use the shared `StateIndicators` components.

### State

- Server state: RTK Query cache (no manual Redux slices for remote data)
- Auth state: `packages/shared/src/authSlice.ts`
- Local UI state: `useState` / `useReducer` in the component

---

## Mobile Conventions

- Screens in `mobile/src/screens/`, named `<Feature>Screen.tsx`
- Components shared across screens go in `mobile/src/components/`
- Use `StyleSheet.create()` — no inline style objects
- Navigation is in `mobile/src/navigation/` — `AppNavigator.tsx` is the outer auth/stack router; `TabNavigator.tsx` is the bottom-tab navigator (`Today` / `Lists` / `People` / `More`) that serves as the authenticated root. Detail screens (TaskDetail, ListDetail, etc.) live on the outer stack so they push above the tab bar.
- Use `expo-haptics` for tactile feedback on significant interactions

---

## Testing

### What to test

| Layer | Test type | Tool |
|---|---|---|
| Backend controllers | Unit | Jest + supertest |
| Backend models | Integration | Jest + mongo-memory-server |
| Shared utility functions | Unit | Jest |
| React components | Unit | React Testing Library |
| API hooks | Unit (mocked) | RTK Query test utils |

### What not to test

- Third-party library behaviour
- Trivial getters/setters with no logic
- Styles and visual snapshots (brittle)

### Running tests

```bash
cd backend && npm test
cd frontend && npm test
```

---

## Adding a New Feature — Checklist

- [ ] Mongoose model updated / created in `backend/src/models/`
- [ ] Model field added to `packages/shared/src/types.ts`
- [ ] Controller written in `backend/src/controllers/`
- [ ] Route registered in `backend/src/routes/` and mounted in `backend/src/app.js`
- [ ] RTK Query endpoint added in `packages/shared/src/api.ts`
- [ ] API endpoint documented in `docs/architecture/api-reference.md`
- [ ] Data model documented in `docs/architecture/data-models.md`
- [ ] Unit tests written
- [ ] `npm run lint` passes
- [ ] `npm run type-check` passes
- [ ] Feature document created or updated in `docs/features/`

---

## Security

- Never log JWT secrets, passwords, or tokens
- Always validate user ownership before allowing mutations (check `req.user._id === resource.owner`)
- Parameterise all MongoDB queries — no string interpolation in query objects
- Keep `helmet` and `cors` configured in `backend/src/app.js`
- Rotate `JWT_SECRET` and `JWT_REFRESH_SECRET` if compromised; all sessions will be invalidated

---

## Related Documents

- [CLAUDE.md](../../CLAUDE.md) — AI prompting guidelines
- [Architecture Overview](../architecture/overview.md)
- [Monorepo & Code Sharing](../architecture/monorepo.md)
