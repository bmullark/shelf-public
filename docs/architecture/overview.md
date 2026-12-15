# Architecture Overview

## System Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                         Clients                                  │
│                                                                  │
│  ┌───────────────────────┐   ┌───────────────────────────────┐  │
│  │   Web (React 18)      │   │  Mobile (React Native/Expo)   │  │
│  │   frontend/           │   │  mobile/                      │  │
│  │                       │   │                               │  │
│  │  Redux Toolkit        │   │  Redux Toolkit                │  │
│  │  RTK Query ──────────────────── RTK Query                 │  │
│  │       │               │   │       │                       │  │
│  └───────┼───────────────┘   └───────┼───────────────────────┘  │
│          │                           │                           │
│          └──────────┬────────────────┘                           │
│                     │  packages/shared/   (shared layer)         │
│                     │  · types.ts                                │
│                     │  · api.ts (RTK Query endpoints)            │
│                     │  · authSlice.ts                            │
└─────────────────────┼────────────────────────────────────────────┘
                      │  HTTP / JSON REST
                      ▼
┌─────────────────────────────────────────────────────────────────┐
│                  Backend  (backend/)                             │
│                                                                  │
│  Express.js  ─►  Routes  ─►  Middleware  ─►  Controllers         │
│                                                  │               │
│                  JWT Auth                        ▼               │
│                  Helmet                      Mongoose            │
│                  CORS                            │               │
└──────────────────────────────────────────────────┼──────────────┘
                                                   │
                                                   ▼
                                        ┌──────────────────┐
                                        │  MongoDB Atlas   │
                                        └──────────────────┘
```

## Technology Choices

| Layer | Technology | Rationale |
|---|---|---|
| API | Express.js | Lightweight, well-understood, easy to extend |
| Database | MongoDB + Mongoose | Flexible schema for evolving task metadata |
| Auth | JWT (access + refresh) | Stateless, mobile-compatible |
| Web state | Redux Toolkit + RTK Query | Cache management, optimistic updates |
| Web UI | React 18 + TypeScript | Type safety, component reuse |
| Mobile | React Native (Expo) | iOS + Android from one codebase |
| Code sharing | npm workspaces monorepo | ~65-70% code reuse between web and mobile |
| Process manager | PM2 | Zero-downtime restarts, log management |
| Reverse proxy | Nginx | SSL termination, static file serving |

## Request Flow

1. Client calls an RTK Query hook (defined in `packages/shared/src/api.ts`)
2. RTK Query issues `fetch` to `{API_URL}/api/{resource}`
3. Express router forwards to the appropriate controller
4. `auth.js` middleware validates the JWT bearer token
5. Controller queries/mutates MongoDB via Mongoose models
6. JSON response flows back; RTK Query updates the Redux cache
7. React re-renders via selector or mutation result

## Three-Tier Task Architecture

```
ItemTemplate  ──────────────────────────────────────────────
   Reusable bank entry (public or private)                 │
   · category: exercise | chore | shopping-item | ...      │
   · defaultMetadata: sets, reps, duration, etc.           │
   · usageCount tracked for popularity                     │
                                                           │ templateRef
Task  ─────────────────────────────────────────────────────┘
   Instance belonging to a List                            │
   · metadata overrides the template defaults              │
   · state: todo → in_progress → done                      │
   · assignees, deadline, recurrence, priority             │
   · parent: Task (for sub-tasks / nested lists)           │
                                                           │
TaskCompletion ─────────────────────────────────────────────
   Execution record                                        │
   · executionData: per-set logs, duration, ratings        │
   · Enables progress charts and history views             │
```

## Key Design Decisions

**Lists over Groups.** The `Group` model is deprecated. Collaboration is modelled through `List.members` and `List.admins`, making groups, shared shopping lists, and workout programmes all the same concept.

**Nested lists via Task.parent.** A task can represent an entire sub-list (e.g. "Do the shopping" → `Shopping List`). Navigation between list levels is handled client-side.

**Shared API layer.** RTK Query slice is defined once in `packages/shared/src/api.ts` and consumed by both web and mobile. New endpoints must be added there, not in platform-specific service files.

**Colour indices, not hex.** List colours are stored as integers referencing `backend/src/config/listColors.js`. This keeps the palette consistent and allows palette-wide changes without data migrations.

## Related Documents

- [Data Models](data-models.md)
- [API Reference](api-reference.md)
- [Monorepo & Code Sharing](monorepo.md)
