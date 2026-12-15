# Notes

Status: **phases 1–2 done** (backend, shared, lists/events/items/Home on mobile + web) · phase 3 (workout + coach) planned · 2026-12-10

A note is a **title + body** left on a list or on any item in it. It is for context, not for doing: "Forecast says heavy rain, dress for it", "Supplier contacts for the kitchen phase", "Low energy today, cut the last set". It is never ticked off and never shows up in plans or suggestions.

Related: [task-list-system](task-list-system.md) · [events](events.md) · [workout](workout.md) · [trainer-portal](trainer-portal.md) · [api-reference](../architecture/api-reference.md) · [data-models](../architecture/data-models.md)

---

## Use cases

| Where | Example | Who sees it |
|---|---|---|
| Workout session | "Snag in left knee, stopped early" | Me, plus my coach if it's shared |
| Exercise in a session | "Bar felt heavy, drop 2.5kg next time" | Me / coach; shows up again in that exercise's history |
| Project list | "Builder's number, permit ref, colour codes" | Everyone on the project |
| Project item | "Measured: 2.4m, not 2.5m" | Everyone on the list |
| Event | "It's going to pour, bring a coat" | Everyone invited |
| Any list | "Note to self: ask Sam about Friday" | Only me |

---

## What came before

- An earlier task-only Note API (`type/title/description`, access via the deprecated `Group`) was mounted at `/api/notes` but never used by either client. Phase 1 **replaced** it; nothing had written notes, so no data was migrated.
- `WorkoutSession.notes` and `ExerciseLog.notes` are free-text strings. The coach's `ClientSession` page shows `session.notes` as "Client notes", but **no mobile UI writes them**. Phase 3 **migrates** any existing values into Note docs and removes both fields.
- `List.description` (the note under a list header) and the exercise prescription `notes` in the builder stay as they are. They describe the thing itself and have one author, so they are not conversational context.

---

## Data model

```js
// backend/src/models/Note.js (rewritten)
{
  title:      String, required, trim, max 120
  body:       String, trim, max 5000, default ''
  author:     ObjectId → User, required
  list:       ObjectId → List, required        // every note lives on a list
  task:       ObjectId → Task, default null    // attached to an item / exercise
  workoutSession: ObjectId → WorkoutSession, default null
  visibility: 'private' | 'shared', default 'private'
  clientRef:  String, default null             // offline idempotency key (unique sparse, per author)
  timestamps: true
}
indexes: { list: 1, createdAt: -1 }, { task: 1, createdAt: -1 }, { workoutSession: 1 }, { author: 1, clientRef: 1 } unique sparse
```

**Why `list` is always required:** access comes from one rule, list membership, which is the same rule `taskAccess.js` uses since the placement security fix. If a note is attached to a task, `list` is set to `task.list`. If it is attached to a session, `list` is set to `session.list`. A note created from Home with no list chosen goes to the user's `isDefault` list.

**Shared types** (`packages/shared/src/types.ts`, replacing the current `Note`):

```ts
export type NoteVisibility = 'private' | 'shared';
export interface Note {
  _id: string;
  title: string;
  body: string;
  author: Pick<User, '_id' | 'name'>;
  list: string;
  task: string | null;
  workoutSession: string | null;
  visibility: NoteVisibility;
  createdAt: string;
  updatedAt: string;
}
export interface CreateNoteRequest {
  list?: string; task?: string; workoutSession?: string;
  title: string; body?: string; visibility?: NoteVisibility; clientRef?: string;
}
export type UpdateNoteRequest = Partial<Pick<Note, 'title' | 'body' | 'visibility'>>;
export interface NoteQuery { list?: string; task?: string; workoutSession?: string }
```

---

## Access rules (`backend/src/utils/noteAccess.js`)

| Action | Allowed when |
|---|---|
| **Read** | You are on the note's list (`list.hasAccess`) **and** (`visibility === 'shared'` **or** you are the author) |
| **Create** | You are on the list. If `task` is set, `canReadTask`. If `workoutSession` is set, it is your session |
| **Edit** (title, body, visibility) | Author only |
| **Delete** | Author, or the list's owner/admin when the note is shared (moderation) |

Consequences, stated once:
- A private note is never visible to anyone else, **including a coach or a list owner**.
- A coach sees a client's note because the coach is a member and admin of the client's programme copy (`programmeCopy.js`). Nothing coach-specific is needed, as long as the note is shared.
- If you lose access to the list, you lose access to its notes, including your own private ones.
- Cascade: deleting a list deletes its notes. Archiving a list keeps them, and they come back on restore. Archiving a task hides its notes with it.

---

## API

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/notes?list=&task=&workoutSession=` | At least one filter. Returns only notes you may read, newest first. `list=` returns **list-level and item notes**, each carrying `task`, so the overview can group them |
| `POST` | `/api/notes` | Body `CreateNoteRequest`. Resolves `list` from `task` or `workoutSession` when omitted. Falls back to the default list when none is given. With `clientRef`, a repeat post returns the existing note (offline replay) |
| `PATCH` | `/api/notes/:id` | Author only |
| `DELETE` | `/api/notes/:id` | Author, or owner/admin for shared notes |

`GET /api/lists/:id` gains `noteCounts: Record<taskId, number>`, counting notes the caller can read, so rows can show a small note marker without an N+1 query.
The coach's `getClientSession` response gains `notes: Note[]` (shared notes for that session and its exercises).

**RTK** (`packages/shared/src/api.ts`): `getNotes(NoteQuery)`, `createNote`, `updateNote`, `deleteNote`. These use the existing `'Note'` tag with ids `list:<id>`, `task:<id>` and `session:<id>`. Mutations also invalidate `List:<id>` so `noteCounts` refreshes.

---

## UI

Fits the current kit: web `frontend/src/components/ui` (Card, Modal, Field, Chip) and mobile `@indy-kitty/ui-primitives`. Theme roles only.

### Components (bottom-up)

Mobile: `mobile/src/components/notes/`. Web: `frontend/src/components/notes/`, with the same names. Form state and the rules both platforms share live in `packages/shared/src/utils/noteForm.ts` (reducer, `canSaveNote`, `noteCreateRequest` / `noteUpdateRequest`) and `utils/notes.ts` (`defaultNoteVisibility`, `sharedNoteAudience`, `canDeleteNote`, `defaultNoteList`, `listLevelNotes`, `noteDateLabel`).

| Component | Job |
|---|---|
| `NoteFormProvider` + `useNoteForm` | Mounted **once, app-wide** (mobile `App.tsx`, web `app/App.tsx`), so any screen opens the form with `openNote({ list, task })` or `editNote(note, list)` and nothing is passed down |
| `NoteFormSheet` (mobile) / `NoteFormModal` (web) | Title (required), body, visibility, and a list field only when nothing fixed the list (Home). It starts on the user's To Do list; on mobile the list choice expands inline, because a second modal on top of the form doesn't stack reliably |
| `NoteVisibilityField` (mobile `SegmentedControl`; web `ChipGroup`) | "Only me" / "Everyone on *Garden party* (5)", or "You and your coach" on an assigned programme |
| `NoteCard` | Collapsed: note icon, title, one muted line (author for others' notes · date), and a lock when private. Tap to expand to the full body, with Edit for the author and Delete for the author, or for list admins on shared notes |
| `NotesSection` | "Notes (n)" + **Add note** (`hideAdd` drops it on list, project and event pages, whose + menu adds notes), then `NoteCard`s: the first 3, then "Show all". On a list it shows only the list's own notes and hides when there are none. On an item it always shows, so you can add the first note |
| `NoteMarker` | Icon + count on an item row (mobile `ListTaskRow`, web `TaskItem`), from `noteCounts` |
| `ListAddMenu` (mobile) | The list page's "+" sheet, "Add to {list}": **Item** / **Note** / **List** |

### Entry points

| Place | What it does |
|---|---|
| **Home "+" (mobile)** `HomeFabMenu` | **Task or note** → the **Quick add** sheet: the note form opened with `openCapture`, with a **Task \| Note** toggle on top (state `capture`, `kind`; the last-picked kind is kept for the session as `lastCaptureKind`). Both tabs: a **List** field (the same `SelectField` row as the task form; To Do by default) that swaps the sheet for the lists under category headings (`NoteListChooser`, `groupListsByCategory`), and a **Save** button. Task mode is a title, an optional **Focus** time, the list (`captureTaskRequest`) and **Add to today’s plan**, ticked by default: Save then puts the task on the plan for the day Home is showing (`planDate`, `capturePlanDate`, `POST /daily-plan/items`). Notes don't go on the plan (a plan holds tasks only); **More** hands title, list and focus to `CreateTask`, opening on its second page |
| **Home (web)** | One **Add** button opening the same Quick add modal (lists in category `optgroup`s); **More** → `/tasks/new` with `title`, `listId` and `step: 'details'` in the route state |
| **Who can see it** | "Only me / everyone on …" shows only when the list has other people on it, or is a coach's copy (`noteVisibilityApplies`); otherwise the note is private |
| **List page "+" (mobile)** | Opens `ListAddMenu` (Item / Note / List). Guest lists keep opening quick add directly |
| **List page (web)** | **+ Note** button next to + Add Item (not on guest lists) |
| **Event "+" / Add** (`AddToEventSheet`, `AddToEventModal`) | **Note** between Task and List |
| **Item page** (mobile `TaskDetail`, web `/tasks/:id`) | `NotesSection` for the item. `GET /tasks/:id` populates the list's `owner`, `members`, `admins` and `assignment` for the audience label and delete rights |

### Where notes show

- **List / project / event overview:** list-level notes appear in `NotesSection` **above** the tasks (after the RSVP bar on mobile events; top of the main column on web), so context comes before to-dos. Item notes show as `NoteMarker` on their row and in full on the item's page.
- **Sub-lists** (project categories, event sub-lists) show their own notes. They do not roll up into the parent.
- Notes never appear in Today, the weekly plan, suggestions or the calendar.

### Workout (phase 3)

- **Player** (`ActiveWorkoutScreen`): `WorkoutActionSheet` gets **"Note on this exercise"** (`task` = exercise, `workoutSession` = session) and **"Note on this session"**. `WorkoutSummaryView` gets an "Add a note about this session" row, the natural "how did it feel" moment.
- **Offline:** notes written in the player go through `workoutOfflineQueue` as a new `note` entry with a client-generated `clientRef`. `WorkoutOfflineSync` replays them, and the server de-dupes on `(author, clientRef)`. This holds the [offline requirement](workout.md#offline-support).
- **Default visibility:** on a programme assigned by a coach, the toggle starts at **"You and your coach"**, because seeing how the session went is the point. Everywhere else it starts at **Only me**.
- **Read back:** `WorkoutSessionDetail` and history cards list session and exercise notes. `ExerciseHistory` shows past notes inline with that exercise's past sets ("last time: knee twinge"). The coach's `/clients/:clientId/sessions/:sessionId` replaces the "Client notes" card with `NotesSection` data from the session payload.
- **Migration** `backend/src/migrations/<date>-workout-notes-to-notes.js`: each non-empty `WorkoutSession.notes` / `ExerciseLog.notes` becomes a Note (`visibility: 'shared'`, since those were already coach-visible), and then the fields are removed. Supports `--undo`, like the personal seed manifest.

---

## Phases

Each phase is one PR off its own feature branch and must pass lint, type-check, tests and docs, plus `npm run ux-map -- --check`.

1. ✅ **Backend + shared.** Rewrite the model, controller and routes. Add `noteAccess.js`, `noteCounts` on `getList`, the types and the RTK hooks. Add cascade on list delete. Tests: the access matrix (private/shared × author/member/non-member/admin), placement checks, `clientRef` idempotency and cascade. Docs: `api-reference.md`, `data-models.md`, and move this file to `docs/features/notes.md`.
2. ✅ **Lists, events, items, Home (mobile + web).** Build the notes components, entry points and markers. Run `ux-map`. A new screen is only needed if the form is a route (on mobile it is a sheet, so no new screen).
3. **Workout + coach.** Player actions, offline queue entry, session/history/exercise-history display, coach session page, and migration.

Out of v1: push notifications for new notes, rich text or attachments, pinning, editing someone else's note, notes on Groups, search.

---

## Decisions (agreed 2026-12-10)

1. **Default visibility is "Only me"** (except on coach-assigned programmes). Leaking a note to self is worse than forgetting to share one.
2. **The list "+" becomes a menu** (Add item / Add note), accepting one extra tap to add an item.
3. **List owners/admins may delete others' shared notes** (moderation) but not edit them.
4. **Title is required.** For quick workout notes the form prefills it ("Session note", or the exercise name), so the user only types the body.

Notes are plain text and nothing on the server reads them. That keeps them compatible with the [encrypted calendars](../future/encrypted-calendars.md) direction: they can be encrypted later without losing any feature.
