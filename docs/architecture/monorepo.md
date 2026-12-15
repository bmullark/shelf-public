# Monorepo & Code Sharing

## Workspace Layout

```
indy-kitty/
├── package.json           # Root — npm workspaces config
├── packages/
│   └── shared/            # @indy-kitty/shared — 100% cross-platform
│       └── src/
│           ├── types.ts          # All TypeScript types (single source of truth)
│           ├── types-workout.ts  # Workout-specific types
│           ├── api.ts            # RTK Query API slice
│           ├── authSlice.ts      # Redux auth state
│           ├── storage.ts        # AsyncStorage adapter
│           ├── utils/units.ts    # Unit conversion helpers
│           └── index.ts          # Barrel export
├── frontend/              # Web app (React 18)
├── mobile/                # Mobile app (React Native/Expo)
└── backend/               # API server (Node.js/Express)
```

**Code reuse target:** ~65–70% shared between web and mobile. The table below is
the **target** layout — see [Current adoption state](#current-adoption-state) for
where the web app actually stands today (mid-migration).

---

## Current adoption state

> **Reality check (2026-11):** `mobile/` is fully on the shared stack
> (`@indy-kitty/shared` + `@indy-kitty/theme` + `@indy-kitty/ui-primitives`).
> `frontend/` now uses the shared api and shared types; a few web-local pieces remain.

- **Done:** the web store registers only the shared `api` slice, the legacy
  `frontend/src/services/api.ts` is deleted, and the web-local `frontend/src/types/index.ts`
  is gone. All web code imports types from `@indy-kitty/shared`.
- **Still web-local:** `frontend/src/features/auth/authSlice.ts` (not yet the shared
  `authSlice`), `frontend/src/config/listColors.ts`, and CSS Modules styling.

The canonical rule stands (types + API hooks live in `packages/shared`); the web
app has simply not finished adopting it. New web work should target the shared
packages, not extend the legacy layer.

---

## What Lives Where (target)

| Code | Location | Reason |
|---|---|---|
| TypeScript types | `packages/shared/src/types.ts` | Single source of truth, used by all packages |
| API calls (RTK Query) | `packages/shared/src/api.ts` | Identical behaviour on web and mobile |
| Auth Redux state | `packages/shared/src/authSlice.ts` | Same logic, same tokens |
| Business logic hooks | `packages/shared/src/` | No platform APIs used |
| Web-specific components | `frontend/src/components/` | DOM/CSS dependencies |
| Web pages | `frontend/src/pages/` | React Router, web layout |
| Mobile screens | `mobile/src/screens/` | React Navigation, native APIs |
| Mobile components | `mobile/src/components/` | React Native primitives |
| Shared mobile components | `mobile/src/components/` | Shared across screens but mobile-only |
| DB models | `backend/src/models/` | Server-side only |
| API controllers | `backend/src/controllers/` | Server-side only |

---

## Adding a New API Endpoint

1. Add the Mongoose model change in `backend/src/models/`
2. Add the controller in `backend/src/controllers/`
3. Register the route in `backend/src/routes/` and mount it in `backend/src/app.js`
4. **Update `packages/shared/src/types.ts`** with any new types
5. **Add the RTK Query endpoint in `packages/shared/src/api.ts`**
6. Add the endpoint to [`docs/architecture/api-reference.md`](api-reference.md)
7. Both web and mobile now have access to the new hook automatically

---

## Adding a New Shared Type

All types are in `packages/shared/src/types.ts` (or `types-workout.ts` for workout-domain types). Export from `index.ts`.

```typescript
// packages/shared/src/types.ts
export interface MyNewModel {
  _id: string;
  // ...
}
```

Import in any package:
```typescript
import { MyNewModel } from '@indy-kitty/shared';
// or directly if within monorepo:
import { MyNewModel } from '../../packages/shared/src';
```

---

## Dependency Rules

- `packages/shared` has **no React Native or DOM dependencies** — it must work in Node.js, web browser, and React Native.
- `frontend/` may import from `packages/shared` but not from `mobile/`.
- `mobile/` may import from `packages/shared` but not from `frontend/`.
- `backend/` does **not** import from any frontend package.

---

## Root Scripts

```bash
npm run web               # Start frontend dev server
npm run mobile:start      # Start Expo
npm run mobile:ios        # Run iOS simulator
npm run mobile:android    # Run Android emulator
npm run build:web         # Production web build
npm run lint              # Lint all workspaces
npm run type-check        # TypeScript check all workspaces
npm run clean             # Remove all node_modules
npm run install:all       # Install all (mobile needs --legacy-peer-deps)
```

---

## Platform-Specific API URLs

The shared `api.ts` reads `API_URL` from environment. Each platform provides this differently:

**Web (`frontend/.env`):**
```
REACT_APP_API_URL=http://localhost:5000
```

**Mobile (`mobile/src/config/env.ts`):** in dev, derived from the Metro host
(`mobile/src/utils/devApiUrl.ts`), so devices follow the machine's current LAN IP;
`EXPO_PUBLIC_API_URL` overrides it. See [local setup](../deployment/local-setup.md#6-mobile-api-url).
