# API Reference

**Base URL:** `http://localhost:5000/api` (development)

All endpoints except `/auth/*` require a `Authorization: Bearer <accessToken>` header. Tokens are obtained from `/api/auth/login` or `/api/auth/refresh`.

---

## Authentication

Token lifetimes differ by platform to match their threat models:

| Client | Access token | Refresh token |
|---|---|---|
| Web | 1 hour | 30 days |
| Mobile | 30 days | 90 days (sliding — resets on each use) |

Each device session holds its own refresh token. Refreshing from mobile does not invalidate a concurrent web session (and vice versa). Up to 10 concurrent sessions are stored per user; the oldest is evicted if that limit is reached.

### `POST /auth/register`
Create a new user account.

**Body:** `{ name, email, password, phone?, clientType?: 'mobile' | 'web', inviteToken?, role?: 'member' | 'coach' }`
**Returns:** `{ user, accessToken, refreshToken }`

`role: 'coach'` is sent by the web coach signup form ([admin-panel.md](../features/admin-panel.md)). With an email that
already has an account it **upgrades** that account to coach if `password` matches
(`200 { user, accessToken, refreshToken, upgraded: true }`; `401` on a wrong password; `name` optional).
Without `role: 'coach'` an existing email is `400 Email already registered`.

Disabled accounts: `login` → `403`, `refresh` → `401`, and any authenticated request → `401 { error: 'Account disabled' }`.

### `POST /auth/login`
**Body:** `{ email, password, clientType?: 'mobile' | 'web' }`  
**Returns:** `{ user, accessToken, refreshToken }`

`clientType` controls token lifetimes (see table above). Omitting it falls back to web defaults.

### `POST /auth/refresh`
Exchange a refresh token for a new access token. Rotates the refresh token — the old token is invalidated and a new one issued. Other device sessions are unaffected.

**Body:** `{ refreshToken }`  
**Returns:** `{ accessToken, refreshToken }`

Tokens carry the `clientType` they were issued for, so a rotated mobile token keeps mobile lifetimes. Refresh tokens issued before this field existed are treated as `web`.

### `POST /auth/logout`
Invalidate the calling device's refresh token. Requires a valid access token.

**Body:** `{ refreshToken? }` — if provided, removes only that token; if omitted, clears all sessions for the user.

### `GET /auth/me`
Current authenticated user (alias of `GET /users/me`, kept for client convenience right after login).

---

## Users

### `GET /users/me`
Current authenticated user profile.

### `PUT /users/me`
Update profile (`name`, `phone`, `image_url`, `preferences`). `role`, `isAdmin`, `subscription` and `disabledAt` are **not** user-editable.

Finish or skip the [welcome wizard](../features/onboarding.md) with `{ onboarding: { completed: true, useCases: ('training'|'household'|'shopping'|'tasks')[] } }`. This sets `onboarding.pending = false` and records `completedAt` and `useCases`. Anything other than `completed: true` is ignored.

### `GET /users/search?query=`
Search users by name or email (for contact/assignee lookup).

### `GET /users/contacts`
Current user's contact list plus pending sent/received contact requests.
**Response:** `{ contacts: User[], sentRequests: ContactRequest[], receivedRequests: ContactRequest[] }`

### `POST /users/contacts/:userId`
Send a contact request (creates a `contact_invitation` notification on the target user). Mutual add happens only when the recipient accepts.
**Errors:** `400` if already a contact or request already pending in either direction.

### `POST /users/contacts/invite`
Send a contact request by email. If a user matches, behaves like `POST /users/contacts/:userId`. If **no** user matches, creates a token-based `contact` Invitation and emails the link (redeemed at signup). Reuses an existing pending invite for the same email rather than duplicating.
**Body:** `{ email }`
**Response (existing user):** `{ message, user: { _id, name, email } }`
**Response (no account yet):** `{ message, invited: true, emailSent: boolean }` (`emailSent` is `false` when `RESEND_API_KEY` is unset — the invite still exists).
**Errors:** `400` if already a contact or a request is already pending.

### `POST /users/discover`
Privacy-preserving contact discovery. The client SHA-256-hashes each normalised phone-book email/phone (see `mobile/src/utils/contactDiscovery.ts` / `backend/src/utils/contactHash.js` — the normalisation must match on both sides) and sends only the digests. The server matches them against `User.emailHash` / `User.phoneHash` and returns the users that exist. Raw address-book data never reaches the server.
**Body:** `{ emailHashes?: string[], phoneHashes?: string[] }` (each a 64-char hex sha256; non-hex entries and anything past 2000 per array are ignored).
**Response:** `{ matches: [{ hash, user: { _id, name, email, image_url } }] }` — one entry per matching hash (a user matched on both email and phone appears twice), excluding the caller. The client maps each `hash` back to the local contact it came from.
**Notes:** email is the reliable key (unique + normalised on the User model); phone matching is best-effort — the last 9 digits (≈ national significant number) are hashed, so it can miss or, rarely, over-match. Existing users get `emailHash`/`phoneHash` on save; pre-existing accounts are backfilled via `backend/src/scripts/backfillContactHashes.js`.

### `DELETE /users/contacts/:userId`
Remove a contact.

### `GET /users/pinned-lists`
Lists the current user has pinned to the home screen.

### `POST /users/pinned-lists/:listId`
Pin a list. (Path param is named `:groupId` in the router for legacy reasons but accepts a list ID.)

### `DELETE /users/pinned-lists/:listId`
Unpin a list.

---

## Groups

### `GET /groups`
All groups the current user belongs to.

### `POST /groups`
Create a group.  
**Body:** `{ name, type?: 'household' | 'family' | 'friends' | 'organisation', users?: string[] }` (`type` defaults to `friends`).

### `GET /groups/:id`
Single group with populated members.

### `PUT /groups/:id`
Update `name`, `type`, `users`, `admins`, `autoAcceptAssignments`, `defaultCurrency` (admins only).
The owner always stays an admin. `defaultCurrency` (ISO 4217) can only change while the
group has no live expenses (**409** otherwise).

### `DELETE /groups/:id`
Owner only.

### `POST /groups/:id/users`
Add a member. Automatically adds them to all lists where `list.group === id`.  
**Body:** `{ userId }`

### `DELETE /groups/:id/users/:userId`
Remove a member. Automatically removes them from all group-owned lists they don't own.

### `GET /groups/:id/lists`
All lists assigned to this group (requires membership).

### `GET /groups/:id/schedule?from=&to=`
Who's doing what across the group's lists ([family lens](../features/family-lens.md)). Members only (`403`). Only lists the caller is on count, so a parents-only list never reaches a child, and other people's private tasks stay out.
**Returns:** `{ from, to, members: [{ _id, name }], lists, tasks, routines, occurrences }`
- `tasks`: dated tasks (`deadline` / `startTime`) in the window, with `assignees`, `rotation.members` and `checkOf` (`{ title, state, deadline, assignees }`) populated.
- `routines`: undated recurring jobs and rotas that aren't done.
- `occurrences`: recurring-event occurrences in the window (as `GET /calendar`), `event.assignees` = who goes.

### Cost-splitting ledger

Money is integer minor units (cents), in the group's `defaultCurrency`. Balances are
derived from the ledger on every read, never stored. All routes require membership.
See [invitations.md Track B](../features/invitations.md#track-b--group-cost-splitting-splitwise-style--planned).

#### `GET /groups/:id/balances`
`{ currency, totalSpent, balances: [{ user, net }], transfers: [{ from, to, amount }] }`.
`net` > 0 means the member is owed money. `transfers` is a simplified set of payments
that squares everyone up (largest debtor pays largest creditor, repeated).

#### `GET /groups/:id/expenses`
Live (not voided) expenses, newest first, with `paidBy` and `participants.user` populated.

#### `POST /groups/:id/expenses`
**Body:** `{ description, amount, participants, paidBy?, splitType?: 'equal' | 'exact', category?, date? }`.
`paidBy` defaults to the caller. Equal split: `participants` is user ids; the leftover
cents go to the lowest ids. Exact split: `participants` is `[{ user, owed }]` and must
sum to `amount`. The payer and everyone in the split must be members. **201** `{ expense }`.

#### `DELETE /groups/:id/expenses/:expenseId`
Voids the expense (sets `voidedAt`; the record stays). Allowed for the payer, whoever
added it, or a group admin.

#### `GET /groups/:id/settlements`
Live payments, newest first, with `from` / `to` populated.

#### `POST /groups/:id/settlements`
**Body:** `{ to, amount, from?, method?, date? }`. `from` defaults to the caller. Only
the payer, the receiver or a group admin can record it. The app records payments; it
never moves money. **201** `{ settlement }`.

---

## Invitations
Token-based, shareable invitations (link / QR). Unlike a `contact_invitation` notification — which requires an existing recipient — an `Invitation` is addressable by an opaque token and can target someone who has **not signed up yet**. Redeemed via deep link (`shelf://invite/<token>`) or automatically at signup (`register` with `inviteToken`). See [`docs/features/invitations.md`](../features/invitations.md).

### `GET /invitations/:token`
**Public (no auth).** Preview an invitation so a not-yet-registered recipient can see who invited them.
**Response:** `{ invitation: { token, type, status, expired, invitedBy: { name, image_url } | null, group: { name, type } | null } }`
**Errors:** `404` if the token is unknown.

### `POST /invitations`
Create a shareable invitation. For `type: 'group'` the caller must be a group admin. When `email` is provided, the invite link is also emailed (via Resend; no-op if unconfigured).
**Body:** `{ type: 'contact' | 'group', groupId?, email?, phone?, channel? }`
**Response:** `{ invitation: { _id, token, type, status, expiresAt }, emailSent, deepLink, webUrl }`
**Errors:** `403` if inviting to a group the caller doesn't administer; `404` if the group doesn't exist.

### `GET /invitations/pending`
**Auth.** Pending, unexpired **trainer** invitations for the signed-in user, matched by `recipient` or by the user's email. Declared before `GET /invitations/:token`. Mobile shows the first one on Today.
**Response:** `{ invitations: InvitationPreview[] }`

### `POST /invitations/:token/accept`
Redeem an invitation for the authenticated user. Contact invites add both users as mutual contacts; group invites add the user to the group and its lists; trainer invites link the `TrainerClient` (`clientUser`, status `active`) and make trainer and client mutual contacts. Idempotent.
**Response:** `{ message, type, groupId?, trainerClientId?, invitedBy }`
**Errors:** `410` if expired/declined/revoked/already-used, or the trainer archived the client; `409` if another account already accepted that trainer invite; `400` when accepting your own contact or trainer invite.

### `POST /invitations/:token/decline`
Decline a pending invitation (the token is the credential, as for accept). A declined trainer invite leaves the client `invited`; the trainer sees "Invite declined".
**Response:** `{ message, type }` · **Errors:** `404` unknown token, `410` not pending.

Signup with `inviteToken` redeems contact/group invites straight away but only **attaches** a trainer invite (sets `recipient`), so the client accepts it explicitly from Today.

---

## Lists

### `GET /lists`
All non-archived lists the current user owns or is a member of. Supports `?groupId=` and
`?type=` filters; `?archived=true` returns the archive instead (archived lists, newest
archived first).

- **Past events are archived on read.** Before querying, events of yours that are over
  (past `endsAt`, or dated before today with no end) are archived along with the lists
  made inside them (`utils/listArchive.archiveFinishedEvents`). They stay in
  `GET /calendar` and in `?archived=true`.
- Each list carries `openedFrom: string[]`: the ids of your lists in the same response
  with a (visible) row that opens it (`Task.subList`). Lists made inside another also
  carry `parentList`. Clients show only top-level lists in the Lists tab
  (`topLevelLists`); a list whose parents you can't see still shows, as do lists that
  only open each other.

### `POST /lists`
Create a list.
**Body:** `{ name, description?, type, color?, settings?, groupId?, deadline?, endsAt?, allDay? }` — `description` (≤ 1000 chars) shows under the header on the list's page. When `groupId` is set, all group members are automatically added as list members. `deadline` is optional (ISO 8601); set it for event-style lists where tasks should be boosted in plan suggestions as the date approaches. `type` may be `event` (a dated list that *happens at* `deadline`) alongside the existing `project` (a dated list *due by* `deadline`). `allDay` (boolean, default `false`): `true` means the `deadline` is a date (an all-day event, or a project due on the day), `false` means it carries a time of day. `endsAt` (ISO 8601, optional) is when an `event` ends; it needs a `deadline` and can't be before it (**400**).

### `GET /lists/:id`
Single list with populated items. A task that opens a sub-list carries it as
`subList: { _id, name, type, color, done, total, active }` (top-level, non-archived tasks
on the child list; `active` counts open ones that are `in_progress` or on the viewer's plan
today), or `null` when the viewer can't see that list. Other people's
private tasks (`isPrivate: true`) are left out. Event lists include `attendance`
with `user` populated (`name`, `email`). `group` is populated with its `name` (the event
page shows it in a pill instead of faces). `noteCounts` maps task id → how many
[notes](#notes) the caller can read on that item (items without notes are left out).

### `PUT /lists/:id`
Update list settings or metadata (admins). On a workout programme, a member the [programme edit rule](../features/trainer-portal.md#programme-assignment--per-client-copy) allows (e.g. a client on their copy of a coach's programme) may send `name` and `description` only. Accepts `description` (`''` or `null` clears it) and `groupId` to assign/reassign the list to a group — new group members are auto-added. Accepts `deadline` (ISO 8601 or `null` to clear), `endsAt` (same rules as create) and `allDay` (boolean).

### `DELETE /lists/:id`
Delete a list (owner only). Hard delete — removes the list and its tasks and notes, and the lists
created inside it (`parentList`) with theirs.

### `PATCH /lists/:id/archive`
Soft-delete (archive) a list — e.g. a workout programme (owner only). Sets
`archivedAt` so the list is hidden from `GET /lists` but retained with its tasks
and completion history. Lists created inside it (`parentList`) are archived or restored
with it. **Body:** `{ archived?: boolean }` (default `true`; pass
`false` to restore). **Response:** `{ list }`.

### `POST /lists/:id/members`
Add a member. **Body:** `{ userId }`

### `DELETE /lists/:id/members/:memberId`
Remove a member.

### `POST /lists/:id/reset`
Reset all tasks on a `shopping` list (or any list with `completionBehavior: 'reset'`) to `state: 'todo'`. Used for "unchecking" a shopping list after a trip.

### `POST /lists/:id/pin`
Toggle pin/unpin of this list for the current user on the home screen.

### `POST /lists/:id/guest-list`
Give an event a guest list. Admins of an `event` list only. Creates a `guests` list shared with the event's owner, members and admins, plus a "Guest list" task on the event that opens it (`subList`). The guest list's `parentList` is the event. `400` if the list isn't an event, `409` (`{ error, listId }`) if it already has one.

**Response 201:** `{ list, task }`

### Event people & lists inside an event

All `event` lists only (`400` otherwise). See [events](../features/events.md).

#### `POST /lists/:id/people`
Invite people. Event admins only (`403`). **Body:** `{ userIds?: string[], groupId? }`
(at least one; a group adds all its members and you must be in it). People already
on the event are skipped. Each new person becomes a member with
`attendance.status: 'invited'`, joins the event's shared lists, and gets a
`list_shared` notification ("Event invitation") to accept or decline.

**Response:** `{ list, added }`

#### `DELETE /lists/:id/people/:userId`
Remove someone (admins), or leave (yourself). Takes them off the event and its shared
lists and drops their attendance row. The organiser can't be removed (`400`).

**Response:** `{ list }`

#### `PUT /lists/:id/people/:userId/admin`
**Body:** `{ admin: boolean }`. Admins only. Admins can edit the event, add people and
add shared lists. The organiser is always an admin (`400`); the person must be on the
event (`404`).

**Response:** `{ list }`

#### `PUT /lists/:id/attendance`
Your own reply. **Body:** `{ status: 'going' | 'maybe' | 'declined' }`. Settles any pending
invitation notification for the event. `declined` takes you off the event and its
shared lists (no more updates) but keeps your row so organisers see the answer; the
organiser can't decline (`400`).

**Response:** `{ list }`, or `{ list: null, left: true }` after declining.

#### `POST /lists/:id/sub-lists`
A list made inside another list (an event's shopping list, a project's packing list, an
event within an event), opened from a row on the parent (`Task.subList`).
`controllers/subListController.js`.
**Body:** `{ name, description?, type?: 'standard' | 'shopping' | 'project' | 'household' | 'hobby' | 'event', isPrivate?, deadline?, endsAt?, allDay? }`.
- Shared (default): goes to everyone on the parent (owner + members). On an event it
  needs an admin (`403`) and the event's admins become its admins.
- `isPrivate: true`: anyone on the parent; only you can see the list and its row.
- `deadline` / `allDay` apply to any type (a project due inside a hobby; `allDay: true`
  means due on the day, not at a time). `endsAt` is kept only for `type: 'event'`
  (same rules as `POST /lists`, `400` for an end before the start).
- The new list's `parentList` is the parent; it's archived and deleted with it.
- `404` if the parent doesn't exist or is archived; `403` if you can't see it.

**Response 201:** `{ list, task }`

### `GET /lists/:id/integration-tokens`
The list's active integration tokens, newest first. List admins only. Never includes the secret or its hash.

**Response:** `{ tokens: [{ _id, name, prefix, scopes, lastUsedAt, revokedAt, createdAt }] }`

### `POST /lists/:id/integration-tokens`
**Body:** `{ name }`. List admins only, `guests` lists only (`400` otherwise). Creates a `guests:write` token bound to this list.

**Response 201:** `{ token: "ikt_…", integrationToken }`. `token` is shown **once**.

### `DELETE /lists/:id/integration-tokens/:tokenId`
Revoke a token on this list. It's refused from then on. `404` if it isn't an active token of this list.

### `GET /lists/quota-status`
Per-list weekly completion progress for lists where `settings.weeklyQuota > 0`. Week boundary is Sunday 00:00 UTC → next Sunday 00:00 UTC.

Completions count on the list itself **and** on the lists its tasks open
(`Task.subList`, one level deep), so "Music ×2" ticks for work in any music project.

**Response:** `{ weekStart, weekEnd, items: [{ list: { _id, name, type, color }, quota, completedThisWeek, remaining }] }`

---

## Integrations

Machine-to-machine endpoints for automations. Authenticated with an **integration token** (`Authorization: Bearer ikt_…`, created per list above), never a user JWT, and a JWT is refused here. `401` for a missing, unknown or revoked token. `403` if the token lacks the scope, its list is archived, or its creator lost the rights it relies on (list admin for list-scoped tokens, app admin for `tickets:triage`). See [guest lists](../features/guest-lists.md#integration-api).

### Ticket triage

Scope `tickets:triage` (an admin-owned token, created with `backend/src/scripts/triageToken.js`). Ticket shape as in `GET /tickets`; `:number` is the ticket number. `by` (optional on every write) is `claude-api` (default), `claude-code` or `human` and goes into the ticket's event trail.

| Endpoint | Does |
|---|---|
| `GET /integrations/tickets?status=new&limit=20` | Tickets in a status, oldest first (limit ≤50) |
| `GET /integrations/tickets/:number` | One ticket with its `events` trail |
| `POST /integrations/tickets/claim` `{ limit? ≤10 }` | Claims up to `limit` of the oldest new tickets (or claims older than 30 minutes) → `triaging`. Returns `{ tickets }` |
| `POST /integrations/tickets/:number/claim` | Claims one; `409` if it isn't waiting for triage |
| `POST /integrations/tickets/:number/release` | Gives a claim back → `new` |
| `PUT /integrations/tickets/:number/assessment` | `{ verdict: valid\|invalid\|needs_info, summary, assessedBy, reasoning?, suspectedArea?, confidence?, model? }` → status becomes the verdict. Allowed until the ticket is fixed or closed |
| `PUT /integrations/tickets/:number/fix` | `{ issueUrl?, branch?, prUrl? }` (https URLs). A `prUrl` moves it to `fix_proposed` |
| `PUT /integrations/tickets/:number/status` | `{ status: fixed\|closed, note? }` |

### `PUT /integrations/guests`
Scope `guests:write`. Upserts guests on the token's list, matched on `externalId`. Rows identical to what's stored aren't written; guests not in the request are left alone. A reply (`yes`/`no`) checks the guest off.

**Body:** `{ guests: [{ externalId, name, status: 'yes'|'no'|'pending', party?, dayAfter?, dietary?, note?, respondedAt? }] }`. 1–500 rows; `party` ≤200, `dietary` ≤500, `note` ≤2000 chars; `respondedAt` ISO 8601. `dayAfter` and `dietary` are kept only for `yes`.

**Response:** `{ received, created, updated, unchanged }`

---

## Tickets

Bug reports from the apps. See [bug reports](../features/bug-reports.md).

### `POST /tickets`
Report a bug. Any signed-in user; 10 per rolling 24 hours (`429` after).

**Body:** `{ title (3-200), description? (≤5000), expected? (≤2000), severity?: 'minor'|'annoying'|'blocking', context: { platform: 'web'|'ios'|'android', appVersion?, screen?, device? } }`

**Response 201:** `{ ticket: { _id, number, title, severity, status, summary, prUrl, createdAt } }`

### `GET /tickets/mine`
The caller's own reports, newest first (same shape as above).

### `GET /tickets?status=`
Admins only. Every ticket with its triage state: `{ tickets: [{ number, title, description, expected, severity, context, status, assessment, fix, createdAt }] }`. Never includes the reporter.

---

## Calendar

The calendar is a **view**, not a store — this endpoint is a thin read that
composes existing List and Task queries. There is no `Event` collection; events
and projects are dated Lists (see [data models → List](./data-models.md#list) and
[Calendar, Events & Projects](../future/calendar-events.md)).

### `GET /calendar?from=&to=`
Dated Lists and dated Tasks the current user can see within a date window.
**Query:** `from`, `to` (both ISO 8601, inclusive).

- **lists:** Lists the user owns or is a member of that overlap
  `[from, to]`: `deadline` (event start / project due date) is in the window, or it
  started earlier and `endsAt` reaches into it. Each carries
  `{ name, type, color, allDay, deadline, endsAt, owner, members, group, archivedAt }`.
  Archived lists are left out, except events: past events are archived automatically
  and the calendar is where you find them again.
  Clients place a list on every day from `deadline` to `endsAt` (`listDayKeys`); Today
  shows the day's events from this (`eventListsOn`).
- **tasks:** non-archived, non-template Tasks owned by or assigned to the user
  whose `deadline` or `startTime` (epoch-ms strings) falls in `[from, to]`, with
  their `list` populated (`name, type, color`).

- **occurrences:** expanded [recurring-event](../features/recurring-events.md)
  occurrences in `[from, to]` (same shape as
  [`GET /events/occurrences`](#get-eventsoccurrencesfromto)); cancelled ones are
  included and flagged `status: 'cancelled'`.

**Response:** `{ from, to, lists: [...], tasks: [...], occurrences: [...] }`

---

## Events

Recurring, time-slotted events (a lesson, an appointment, a focus block). An event
is a **Task with `eventSchedule`** — usually filed on a hobby / project List — and
other Tasks link to it via `linkedEvent`. Occurrences are never stored; they are
expanded on read. See [Recurring Events](../features/recurring-events.md) and
[data models → Task](./data-models.md#task).

**Occurrence shape:** `{ occurrenceDate, date, startTime, durationMinutes, start, end,
status: 'scheduled'|'moved'|'cancelled', event: { _id, title, description, list, eventSchedule },
linkedTasks: [{ _id, title, state }], prepCompletions }` — `occurrenceDate` is the
original local date (the key for cancel / move); `date` / `startTime` reflect a move;
`start` / `end` are UTC ISO; `prepCompletions` counts the user's completions of linked
tasks since the previous non-cancelled occurrence.

### `GET /events/occurrences?from=&to=`
All occurrences (including cancelled) of events the user can see — owned, assigned,
or on a list they belong to — in `[from, to]` (ISO 8601; window ≤ 400 days).
**Response:** `{ from, to, occurrences: [...] }` sorted by `start`.

### `GET /events`
The user's event series (event Tasks, `list` populated). **Response:** `{ events: [Task] }`
No app screen calls this (they use `/events/occurrences`); kept for integrations. The RTK `getEvents` hook was removed in the UX audit cleanup.

### `POST /events`
**Body:** `{ title, description?, list?, eventSchedule: { daysOfWeek: number[], startTime: 'HH:mm', timezone: IANA, startDate: 'YYYY-MM-DD', endDate?, intervalWeeks? (1–4, default 1), durationMinutes? (5–1440, default 60), location? } }`.
`daysOfWeek` uses JS numbering (0 = Sunday). The caller must have access to `list`.
**Response (201):** event detail (see `GET /events/:id`).

### `GET /events/:id`
**Response:** `{ event: Task, linkedTasks: [Task], upcoming: [occurrence] }` — `upcoming`
covers the next 8 weeks.

### `PUT /events/:id`
Partial update of `title`, `description`, `list`, `eventSchedule`. Existing
per-occurrence exceptions are kept (they are only edited via the endpoint below).
**Response:** event detail.

### `PUT /events/:id/occurrences/:date`
Cancel, move or restore **one** occurrence. `:date` is the occurrence's original
`YYYY-MM-DD` (400 if the series has no occurrence that day).
**Body:** `{ status: 'cancelled' | 'moved' | 'scheduled', newDate?: 'YYYY-MM-DD', newStartTime?: 'HH:mm' }` — `scheduled` removes the override.
**Response:** `{ occurrence }`

### `PUT /events/:id/linked-tasks`
Link (`linked: true`, default) or unlink an existing task. An event cannot be linked
to another event. **Body:** `{ taskId, linked? }` **Response:** `{ task }`

### `POST /events/:id/linked-tasks`
Create a task linked to the event, filed on the event's list.
**Body:** `{ title, effort? }` **Response (201):** `{ task }`

Delete an event with [`PATCH /tasks/:id/archive`](#patch-tasksidarchive); linked
tasks are kept.

---

## Tasks

### `POST /tasks`
Create a task. `list` must be a list you're on and `parent` a task you can see (`403` otherwise). On a workout programme `list`, the [programme edit rule](../features/trainer-portal.md#programme-assignment--per-client-copy) applies (`403` on a locked copy).
**Body:** `{ title, list?, subList?, description?, assignees?, deadline?, metadata?, templateRef?, parent?, priority?, effort?, recurrence?, schedule?, type?, rotation?, checkOf? }`

`rotation: { members: [userId…], turn? }` makes the task a **chore rota**: whoever's
turn it is becomes the sole (accepted) assignee. At least two different people, all
on the task's list, otherwise **400**. `checkOf` points a check task at a task the
caller can read (**400** otherwise), e.g. a parent's "Check Mia's homework". Both
work on `PUT` too (`null` clears). See [family lens](../features/family-lens.md).

`list` is the list this task **belongs to**; `subList` is the list it **opens**
(nullable; `PUT` with `null` clears it). `subList` must be a list the caller can
access and not the task's own list, otherwise **400**. `priority` (1–5) and `effort`
(minutes) are persisted on both create and `PUT`.

`recurrence` is the canonical repeat pattern (`daily`, `every-other-day`,
`weekly`, `bi-weekly`, `monthly`, `quarterly`, `bi-annually`, `annually`, or
`null`); it is what the planning/suggestion loop reads. (`recurring` —
`daily`/`weekly`/`monthly` — is the deprecated legacy field, still accepted.)

### `GET /tasks`
Query tasks. Supports `?state=` and `?type=`. Rows in `guests` lists (RSVPs) are left out; they are people, not tasks. Archived tasks are left out; `?archived=true` returns only archived ones instead (newest first, up to 200, `list` populated) for the Archive page.

### `GET /tasks/:id`
Single task with completions. `rotation.members` and `checkOf` (title, state, deadline, assignees) are populated. `subList` is returned as a summary with
progress, as on `GET /lists/:id`. `list` is populated with `name`, `type`, `owner`,
`members`, `admins` and `assignment` (for the item's [notes](#notes)). Notes come from `GET /notes?task=`.

### `PUT /tasks/:id`
Update a task (accepts `recurrence` among other fields). Moving it (a different `list` or `parent`) needs the same access as creating there (`403` otherwise); re-sending the current values isn't a move. On a workout programme, changing `title`, `description`, `type`, `metadata`, `sortOrder`, `parent` or `list` also needs the [programme edit rule](../features/trainer-portal.md#programme-assignment--per-client-copy) (`403` on a locked copy); `state` and `assignees` don't. State transitions happen via this endpoint — there is no separate `PATCH /tasks/:id/state` route; `state` is `todo`, `in_progress` or `done`. `boardPinned` (boolean): on a row that opens a list, `true` keeps it in its own `state`'s board column instead of the one its items give it (the board sets it on a drag). `hiddenFromCircle` (boolean): leaves the item out of everything shared with your [circle](#circle), counts included.

### `DELETE /tasks/:id`
Delete a task: its owner, or on a workout programme anyone the [programme edit rule](../features/trainer-portal.md#programme-assignment--per-client-copy) allows (a client removing a coach's exercise from their copy). Hard delete; the item's notes go with it.

### `PATCH /tasks/:id/archive`
Soft-delete (archive) a task — e.g. a workout session, or "clear completed" on a
pinned list. Same access rule as `PUT /tasks/:id` (owner, assignee, or member of
the task's list), so members of a shared list can clear each other's items.
On a workout programme the [programme edit rule](../features/trainer-portal.md#programme-assignment--per-client-copy) decides instead: a client may archive from
their copy unless the coach locked it (`assignment.clientCanEdit: false`). Sets
`archivedAt` so the task is hidden from list/session queries but retained with
its children and completion history (a session can be rebuilt later). **Body:**
`{ archived?: boolean }` (default `true`; pass `false` to restore). **Response:**
`{ task }`.

### `PUT /tasks/:id/accept-assignment`
Accept a task assignment for the current user (moves `assigneeStatus.<userId>` to `accepted`).

### `PUT /tasks/:id/decline-assignment`
Decline a task assignment (removes the user from `assignees` and fires a `task_assignment_declined` notification to the owner).

### `GET /tasks/chore-suggestion`
Returns up to three quick chore suggestions (one per effort bucket: 5, 10, 15 min) plus the single most-overdue long chore (effort > 15 min, past its recurrence period). Suggestions and the long chore carry the same `intent` (weekly-intent progress) and `suggestedOwner` (turn-taking) enrichment as [`/daily-plan/suggestions`](#get-daily-plansuggestions), for platform parity. Slated to merge with it — see [suggestion-endpoint-consolidation](../future/suggestion-endpoint-consolidation.md).
**Response:** `{ suggestions: [{ task, effortBucket: 5|10|15, daysSinceCompletion: number|null, intent, suggestedOwner }], longChore: { task, daysSinceCompletion: number|null, intent, suggestedOwner } | null }`

### `GET /tasks/templates/exercises`
List exercise-bank tasks (templates with `isTemplate: true` and the exercise item type). Structured classification (`metadata.workout.muscleGroup`, `metadata.workout.equipment`) is what the picker filters on; see the shared `exerciseMuscleGroup` / `exerciseEquipment` helpers (`packages/shared/src/exercise-bank.ts`).

### `POST /tasks/templates/exercises`
Create a custom exercise template.
**Body:** `{ title, description?, muscleGroups?, muscleGroup?, equipment?, videoUrl? }` — `muscleGroups` (de-duplicated array; legacy `muscleGroup` folded in) and `equipment` are stored (lower-cased) on `metadata.workout` so the new template is immediately filterable; `videoUrl` (http/https only) is stored as `metadata.workout.videoUrl` for the bank's demo player. Existing templates are backfilled by `backend/src/scripts/backfill-exercise-muscle-groups.js` (muscle group inferred via `backend/src/config/muscleGroups.js`).

### `GET /tasks/templates/:itemTypeName`
Item templates for any item type by name (used by list-creation wizards).

---

## Notes

A title + body on a list, one of its items, or a workout session. You can read a note when you're on its list **and** it's `shared` or yours. See [Notes](../features/notes.md).

### `GET /notes?list=&task=&workoutSession=`
Notes the caller can read, newest first, `author` populated (`_id`, `name`). Pass at least one filter (**400** otherwise). `list` returns the list's own notes and those on its items (each carries `task`). `task` and `workoutSession` narrow to that item or session; their list must be one you're on (**404** otherwise).

### `POST /notes`
**Body:** `{ title, body?, visibility?, list?, task?, workoutSession?, clientRef? }`. `title` ≤ 120 chars (required), `body` ≤ 5000, `visibility` `private` (default) | `shared`. The note's list comes from `workoutSession` (yours only), else `task` (one you can read), else `list`, else your default list; targets on different lists are a **400**, a list you're not on a **404**. With `clientRef`, sending the same one again returns the first note (**200**) instead of creating another — used for offline replay. **201** `{ note }`.

### `PATCH /notes/:id`
Change `title`, `body` or `visibility`. Author only (**403**). Returns `{ note }`.

### `DELETE /notes/:id`
The author, or for a `shared` note the list's owner or an admin (**403** otherwise).

---

## Circle

Opt-in sharing of how your day, your week's intentions or a list is going, with celebrations, cheers, notes and nudges. Someone else's day, week and shared lists are only ever read through `GET /circle/people/:userId/day`. See [Circle](../features/circle.md).

### `GET /circle?date=YYYY-MM-DD`
Your circle for `date` (default: today in your circle timezone): `{ date, shares, following, invitations, moments, preferences }`. `shares` are yours, each with `subject` (`daily_plan` | `weekly_intentions` | `list`), `list` (`{ _id, name }` for list shares), `audience` (`group` or `user`), `detail`, `celebrate`, `pausedUntil` and `followers` (`accepted` false while invited; declined left out). `following` is one entry per person who shares something with you now, with `follows` (`_id`, `status`), `muted` and `day` (the projection below). `invitations` are pending follows (`_id`, `owner`, `detail`, `subject`, `list`). `moments` are the last 48 hours' celebrations from people you follow, through a share you can still see: `{ _id, kind (day_done | intention_met | list_done), label, day, createdAt, person, myCheer }`. Also creates pending follows (and a `circle_invitation`) for group shares that reached a group after you joined it.

### `POST /circle/shares`
**Body:** `{ audience: { group } | { user }, subject?, list?, detail?, celebrate? }`. Share with a contact (**404** if not one of your contacts) or a group you're in (**404** otherwise); exactly one audience (**400**). `subject` `daily_plan` (default) | `weekly_intentions` | `list`; a list share needs `list`, a list you can open (**400** without, **404** if you can't open it). `detail` `progress` (default) | `titles`. `celebrate` (default false) tells followers when you finish the day, meet a weekly intention or finish the list. Each audience member gets a pending follow and a `circle_invitation`. Sharing the same subject (and list) again with the same audience updates `detail`/`celebrate` (**200**) instead of duplicating; a new share is **201** `{ share }`.

### `PATCH /circle/shares/:id`
Owner only (**404**). **Body:** `{ detail?, celebrate?, pausedUntil? }` (`null` resumes).

### `DELETE /circle/shares/:id`
Owner only. Removes the share and every follow of it; followers lose access at once.

### `POST /circle/follows/:id/:action`
`action` `accept` (also unmutes) | `decline` (also "stop following") | `mute` (still visible, quiet). Your own follows only (**404**). Clears the matching `circle_invitation`.

### `GET /circle/people/:userId/day?date=`
Everything the owner shares with you, for `date`: `{ person, date, sharesDay, detail, progress: { done, inProgress, total }, items, week, lists, myCheers, nudgedToday }`.
- **Day** (`sharesDay`): uses the widest `detail` of their live day shares you follow; `items` (`task`, `title`, `status` `todo|in_progress|done`) only at `titles`. Without a day share, `sharesDay` is false and the counts are zero.
- **Week** (`week`, or null): `{ detail, weekStart, intentions: [{ _id, label, done, target, met }] }` for the Monday–Sunday week around `date`. `done` counts days an item for that intention was done (list intentions: items from that list; free-text ones: their own task). `label` is null at `progress`.
- **Lists** (`lists`): each shared list they can still open, `{ _id, name, detail, progress, items }`, top-level open items first then done (up to 50), titles only at `titles`.

Items hidden from circle and skipped items are left out of counts and titles everywhere. **404** when nothing is shared with you (not shared, not following, paused, or you left the group).

### `PATCH /circle/preferences`
**Body:** `{ receive?: { cheers?, planNotes?, nudges?, celebrations? }, weeklyRecap?, quietHours?: { start?, end? } (HH:MM), timezone?, pausedUntil? }`. Returns `{ preferences }`.

---

## Encouragements

### `POST /encouragements`
**Body:** `{ to, kind, day?, task?, moment?, emoji?, template?, text? }`.
- `cheer`: `emoji` one of 👏 🔥 💪 ❤️ 🎉, `day` required; with `task`, the item must be visible to you and done (**400**); with `moment`, a celebration of theirs you can still see (**404**), stored on the moment's day with target `moment:<id>`. One per sender per target: sending again changes the emoji (**200**).
- `plan_note`: `day` and `text` (≤ 280) required. Expires after 7 days.
- `nudge`: `template` `thinking_of_you | you_got_this | walk_later | how_is_it_going`, optional `text`. The server sets `day` to the recipient's today; one per sender per recipient per day (**429**).

**404** unless you can see the recipient's day. If they've switched that kind off or paused, it's dropped and you get **202** `{ delivered: false }` without being told why. Otherwise **201** `{ delivered: true, encouragement }`, and a notification (in-app only during their quiet hours).

### `GET /encouragements?day=YYYY-MM-DD`
What you've received for that day (cheers on your day and items, notes) plus any notes and nudges you haven't dismissed. `from` populated. Newest first.

### `PATCH /encouragements/:id/seen`
Dismiss a note or nudge (yours only, **404**).

---

## Task Completions

Mounted at `/api/completions`.

### `POST /completions/tasks/:taskId`
Log a completion for a task: its owner, an assignee, or anyone on its rota. On a
rota the turn passes to the next person (whoever did it), who becomes the assignee.
**Body:** `{ notes?, metadata?, skipped? }`

### `GET /completions/tasks/:taskId`
Completion history for a task. **Query:** `limit?`, `offset?`.

### `GET /completions/tasks/:taskId/stats`
Stat summary (total, last completed, average gap, streak) for a single task.

### `GET /completions/history`
Current user's completion history across all tasks. **Query:** `startDate?`, `endDate?`, `limit?`, `offset?`.

### `GET /completions/stats`
Aggregate stats for the current user. **Query:** `period=day|week|month|year`.

---

## Item Templates (Task Bank)

### `GET /item-templates/search?query=&category=&limit=`
Search public + creator-owned templates.

### `GET /item-templates/popular?category=&limit=`
Popular templates by `usageCount`.

### `GET /item-templates/by-category`
Templates grouped by category.

### `GET /item-templates/:id`

### `POST /item-templates`
Create a template (authenticated user becomes creator).

### `PUT /item-templates/:id`
Update (creator only).

### `DELETE /item-templates/:id`
Delete (creator only).

---

## List Templates

Opinionated list creation wizards (e.g. household chores).

### `GET /list-templates`
All available template types.

### `GET /list-templates/:type`
Template definition including suggested tasks and rooms.

### `POST /list-templates/create`
Create a list from a template.  
**Body:** `{ templateType, name?, sharedWith?, rooms?, selectedTasks, taskCustomizations?, customRooms? }`  
**Returns:** `{ list, tasks, taskCount }`

---

## Daily Plan

The daily plan is identified by user + date, not by an `:id` — the routes operate on the current user's plan for an implicit or explicit date.

### `GET /daily-plan`
Get or create today's plan for the current user.

### `GET /daily-plan/:date`
Get or create the plan for a specific date (`YYYY-MM-DD`).

### `POST /daily-plan/auto-populate`
Add tasks whose `schedule` matches the target date to the plan (without removing existing items).
**Body:** `{ date? }`

### `POST /daily-plan/items`
Add a task to a daily plan.
**Body:** `{ taskId, date? }`

### `DELETE /daily-plan/items/:taskId`
Remove a task from a daily plan. **Query:** `date?`.

### `PUT /daily-plan/items/:taskId`
Update an item's status on the plan.
**Body:** `{ status: 'planned' | 'in_progress' | 'completed' | 'skipped', notes?, metadata?, date? }`
Status `completed` also creates a `TaskCompletion` record.

### `PUT /daily-plan/reorder`
Reorder items.
**Body:** `{ orderedTaskIds: string[], date? }`

> **Quick add:** there is no dedicated quick-item endpoint. "Quick add" in the
> clients creates a real (title-only) Task via `POST /tasks` and adds it to the
> plan with `POST /daily-plan/items`.

### `POST /daily-plan/add-list`
Append every incomplete task from a list to a daily plan (honours `completionBehavior: 'reset'` for shopping lists).
**Body:** `{ listId, date? }`

### `POST /daily-plan/confirm`
Mark a daily plan as user-confirmed.
**Body:** `{ date? }`

### `POST /daily-plan/tasks/:taskId/push`
Push a task's deadline forward and move its placement to tomorrow or 7 days out.
**Body:** `{ action: 'tomorrow' | 'next_week' }`
Note: this is the older "push" path; the newer rollover flow (below) does not mutate future deadlines, only past ones.

### `POST /daily-plan/tasks/:taskId/close`
Close/archive a task (owner only). Sets `state: 'done'` and removes from today's plan.

### `GET /daily-plan/suggestions`
Tasks the user might add to today. Ranking (pure logic in `utils/suggestionRanking.js`):
1. Weekly-plan items scheduled for today
2. Tasks on a list whose `deadline` is within 14 days, **or** linked to a recurring event
   with a non-cancelled occurrence in the next 7 days (`eventPrep`) — soonest first
3. Tasks on a list with an active weekly intent ("do X ×N") still short of its count this week (most-behind first)
4. Never-completed tasks
5. Most overdue (days-since-completion descending)

Capped at 20.

**Response item shape:** `{ task, list: { _id, name, type, deadline? }, daysSinceCompletion, daysUntilDeadline, lastCompletedAt, intent: { targetCount, completedThisWeek, remaining } | null, suggestedOwner: { _id, name } | null, eventPrep, fromWeeklyPlan }`

- `intent` — weekly-intent progress for the task's list (drives tier 3).
- `eventPrep` — `{ event: { _id, title }, start, daysUntil } | null`: the next occurrence of the event this task preps for (drives tier 2). Recurring-event tasks themselves are never suggested.
- `suggestedOwner` — turn-taking hint for a shared list: the member who has gone longest without doing the chore (a suggestion, not enforced).

### `GET /daily-plan/run-up`
Lead-time run-up prompts: dated Lists whose `deadline` falls 1–56 days out, nudging the user to plan the run-up before deadline-urgency ranking surfaces the tasks. See [planning → Lead-time run-up prompts](../features/planning.md#lead-time-run-up-prompts).

**Response:** `{ prompts: [{ list: { _id, name, type, color, deadline }, daysUntil, weeksUntil, taskCount, incompleteCount, hasRunUpTasks }] }` — sorted soonest-first; `hasRunUpTasks: false` means no run-up tasks captured yet.

### `GET /daily-plan/search`
Search the user's tasks and lists by title. **Query:** `query` (min 2 chars).
**Response:** `{ tasks: Task[], lists: ListSummary[] }`

### `GET /daily-plan/rollover`
Return items left over from yesterday: tasks on yesterday's plan that weren't completed, recurring tasks whose schedule matched yesterday with no completion logged, and tasks whose `deadline` is in the past. Excludes anything already on today's, tomorrow's, this-week's, or next-week's plan, and anything completed today.

**Response:** `{ items: [{ task: <populated Task> }] }`

### `POST /daily-plan/rollover/:taskId`
Action a rollover item.
**Body:** `{ action: 'complete' | 'today' | 'tomorrow' | 'next_week' }`

- `complete` — logs a TaskCompletion dated yesterday end-of-day; if the task is non-recurring, marks it `done`.
- `today` — adds the task to today's daily plan.
- `tomorrow` — adds the task to tomorrow's daily plan. If the task's deadline is in the past, pushes the deadline to tomorrow; future deadlines are left alone.
- `next_week` — adds the task to next week's weekly plan (default day: Sunday). If the deadline is in the past, pushes it forward by 7 days.

In all four cases, if yesterday's plan contained an item for this task, that item is marked `completed` (for `complete`) or `skipped` (otherwise) so the task does not re-appear in subsequent rollover queries.

**Response:** `{ ok: true, action }`

---

## Weekly Plan

The weekly plan is identified by user + week-start (**Monday**, weeks run Mon → Sun); routes operate implicitly on the current user's plan. A plan also carries the week's **intentions** ("do X ×N this week", seeded from lists' `weeklyQuota`), a lightweight **capacity** note, and **focusLists** (loose whole-list commitments the daily planner prompts against day by day — see [planning → Plan ahead](../features/planning.md#lead-time-run-up-prompts)). Plan **items** carry `estimatedDay` (0–6, or `null` for "committed this week, any day").

### `GET /weekly-plan`
Get or create this week's plan for the current user.

### `GET /weekly-plan/by-date?date=YYYY-MM-DD`
Get or create the plan for the week containing the given date.

### `GET /weekly-plan/day?date=YYYY-MM-DD`
Items assigned to a specific day-of-week from the plan containing that date.

### `POST /weekly-plan/items`
Add a task to the weekly plan (a specific commitment). Omit `estimatedDay` (or send `null`) to commit for the week without a specific day.
**Body:** `{ taskId, estimatedDay?: 0-6 | null, date? }`

### `DELETE /weekly-plan/items`
Remove a task. **Body:** `{ taskId }`.

### `PUT /weekly-plan/items/status`
Update an item's status.
**Body:** `{ taskId, status: 'planned' | 'in_progress' | 'completed' | 'skipped' }`

### `PUT /weekly-plan/items/estimated-day`
Re-assign an item to a different day of the week.
**Body:** `{ taskId, estimatedDay: 0-6 }`

### `PUT /weekly-plan/reorder`
Reorder items.
**Body:** `{ orderedTaskIds: string[] }`

### `PUT /weekly-plan/intentions`
Replace the week's intentions (priorities). Each entry references a `list` (quota-derived) **or** carries a free-text `label`; `targetCount` is clamped to 0–21. A free-text priority may carry a `task` id — the client creates a Task for the label so the priority is trackable and can be scheduled onto a day.
**Body:** `{ intentions: Array<{ list?, label?, task?, targetCount?, fromQuota? }>, date? }`

### `PUT /weekly-plan/capacity`
Merge the week's capacity/context (partial update).
**Body:** `{ capacity: { energy?: 'low'|'medium'|'high', away?: boolean, focus?: string[], sundayMode?: 'prep'|'rest'|'social', notes? }, date? }`

### `POST /weekly-plan/focus-lists`
Add a loose focus list (whole-list commitment) for the week. Deduped by list.
**Body:** `{ listId, date? }`

### `DELETE /weekly-plan/focus-lists/:listId`
Remove a focus list from the week.

### `POST /weekly-plan/confirm`
Mark the weekly plan as user-confirmed.

---

## Workouts

### `POST /workouts/sessions`
Start a session, or resume one. The caller must be able to read the workout day (owner, assignee, or member of its list). Otherwise the response is `403`.
**Body:** `{ workoutDayId, phaseId?, deviceType?, appVersion? }`
**Response:** `{ session, resumed }`.
- If the user has an `in_progress` session for this day started in the last 12 hours, it is returned with `200` and `resumed: true`.
- Otherwise a new session is created: `201`, `resumed: false`.
- Older `in_progress` sessions are first closed as `abandoned`.

### `GET /workouts/sessions/:sessionId`
Single session with populated `exerciseLogs`. Each log's `exercise` and `substitutedExercise` are populated.

### `GET /workouts/sessions/:sessionId/breakdown`
One of your own sessions summed up: the same response as
[`GET /trainer/clients/:clientId/sessions/:sessionId`](#get-trainerclientsclientidsessionssessionid), for the athlete (`404` if it isn't theirs).
Used by web `/workouts/session/:sessionId`.

### `GET /workouts/sessions`
Current user's sessions. **Query:** `workoutDayId?`, `phaseId?`, `status?`, `limit?`, `offset?`. First closes the user's `in_progress` sessions older than 12 hours as `abandoned`.

### `PATCH /workouts/sessions/:sessionId`
Update status, notes, RPE, endTime, metadata.
**Body:** `{ status?, notes?, overallRPE?, endTime?, metadata? }`

### `POST /workouts/sessions/:sessionId/exercises/:exerciseId/log`
Get or create the `ExerciseLog` for a session+exercise pair. Idempotent.
**Body (optional):** `{ substitutedExerciseId? }` — the exercise actually
performed when the prescribed `:exerciseId` was swapped mid-session. Pass the
substitute's task id to record the swap, or `null` to clear a prior swap (revert).
Omit the key to leave any existing substitution untouched. The log stays
attributed to the prescribed `:exerciseId`; `substitutedExercise` records the swap.

### `POST /workouts/exercise-logs/:logId/sets`
Log (or overwrite) a set.
**Body:** `{ setNumber, weight?, reps?, rpe?, notes? }`

### `PATCH /workouts/exercise-logs/:logId/sets/:setNumber`
Correct a logged set in place.

### `PATCH /workouts/exercise-logs/:logId`
Mark exercise log completed or skipped, set notes or skipReason.

### `GET /workouts/exercises/:exerciseId/history?limit=`
Previous `ExerciseLog` entries for an exercise. Includes sessions where it was the
prescribed exercise **and** sessions where it stood in as a substitute for another
movement, so swaps surface in both exercises' histories. `exercise` and
`substitutedExercise` are populated with `title` so clients can label the swap.
Filters on a completed set (the mobile player logs `set.completed` but never the
log-level `completed` flag).

### `GET /workouts/exercises/:exerciseId/personal-best?metric=weight|reps|volume`
Personal best for an exercise on a given metric. Only counts sessions whose sets
reflect this exercise's real performance — i.e. it was prescribed and *not* swapped
away, or it was performed as a substitute — so a swapped-away session's weights
never pollute the PB.

### `GET /workouts/exercises/:exerciseId/details`
Combined view: exercise document + recent 10 logs (see `/history` for swap
inclusion) + PBs for weight/reps/volume + average performance. The average, like
the PB, is computed only from sessions whose sets reflect this exercise.

### `GET /workouts/workout-days/:workoutDayId/exercises`
Exercises for a workout day, grouped by `warmup`, `main`, `cooldown`. Resolves exercises from child tasks, list items, or `task.list` membership (in that order).

---

## Notifications

### `GET /notifications`
Current user's notifications. **Query:** `limit?`, `skip?`, `unreadOnly?`.
**Response:** `{ notifications: AppNotification[], pagination: { total, limit, skip, hasMore }, unreadCount }`.

### `GET /notifications/unread-count`
`{ count }` — count of unread notifications.

### `PUT /notifications/:id/read`
Mark a single notification as read.

### `PUT /notifications/read-all`
Mark all notifications as read.

### `DELETE /notifications/:id`
Delete a notification.

### `POST /notifications/:id/accept-invitation` / `decline-invitation`
Accept or decline a `group_invitation` (adds to / does not add to the group; sets `invitation.status`).

### `POST /notifications/:id/accept-list-invitation` / `decline-list-invitation`
Accept or decline a `list_shared` invitation (joins or does not join the list).

### `POST /notifications/:id/accept-contact-invitation` / `decline-contact-invitation`
Accept or decline a `contact_invitation`. Accepting performs a mutual contact add.

> **Task-assignment accept/decline** is handled on the Task itself via `PUT /tasks/:id/accept-assignment` and `PUT /tasks/:id/decline-assignment` — see the [Tasks](#tasks) section.

### `POST /notifications/push-token`
Register an Expo push token for the current user/device.
**Body:** `{ token, platform: 'ios' | 'android' | 'web' }`

### `DELETE /notifications/push-token`
Unregister a push token.
**Body:** `{ token }`

### `GET /notifications/preferences`
Current user's notification preferences (`dailyPlanReminder`, `weeklyPlanReminder`, `weekendPlanReminder`, per-type channel toggles).

### `PUT /notifications/preferences`
Replace preferences.
**Body:** `{ preferences: NotificationPreferences }`

### Notification types
A notification is typed as `AppNotification` (`packages/shared/src/types.ts`): `{ _id, recipient, type: NotificationType, title, message, data?, read, actionRequired?, actionType?, invitation?, expiresAt?, createdAt, updatedAt }`. The contextual `data` bag holds route params such as `taskId`, `groupId`, `listId`, `reminderTime`, `targetDate`.

Recognised values for `NotificationType`: `daily_plan_reminder`, `weekly_plan_reminder`, `weekend_plan_reminder`, `task_assigned`, `task_assignment_declined`, `task_completed`, `task_status_changed`, `group_invitation`, `group_added`, `list_shared`, `list_activity_digest`, `contact_invitation`.

`actionType` (drives the tap action) is one of: `accept_group_invitation`, `accept_contact_invitation`, `accept_task_assignment`, `accept_list_invitation`, `view_task`, `view_list`, `create_plan`, `none`.

Invitation-style notifications (`group_invitation`, `contact_invitation`, `task_assigned`, `list_shared`) carry a `NotificationInvitation` sub-document with `{ status: 'pending' | 'accepted' | 'declined', invitedBy, groupId?, taskId?, listId? }`.

---

## Home

### `GET /home`
Aggregated home screen data (todo summary + pinned lists grouped by type). Archived tasks are excluded from pinned lists.

---

## Types

### `GET /types`
All item types.

### `GET /types/:id`
A single type.

### `POST /types`
Create a custom type.

### `PUT /types/:id`
Update a type.

### `DELETE /types/:id`
Delete a type.

---

## Trainer portal

Web trainer portal — see [Trainer Portal](../features/trainer-portal.md). Every
`/trainer/*` route is scoped to the requesting trainer (`TrainerClient.trainer`);
another trainer's client id returns 404.

### `GET /trainer/clients?includeArchived=`
The trainer's clients (archived excluded unless `includeArchived=true`), each with
`stats: { programmes, currentProgramme, lastSessionAt, sessionsLast30Days, nextAppointmentAt }` (`currentProgramme` = name or null).
**Response:** `{ clients: TrainerClient[] }`

### `POST /trainer/clients`
**Body:** `{ name, email?, phone?, goals?, notes? }`. The client is always created
`invited` with `clientUser: null`. They are **never linked by email match**, only when they accept.
With an `email`, a trainer invitation is issued: an email (sign-up variant if no account) and,
for existing users, an in-app/push `trainer_invitation`. An invite failure doesn't fail
the create. `409` if the trainer already has a client with that email.
**Response:** `201 { client (with invite), inviteUrl, emailSent }`. `inviteUrl` lets the
trainer share the link by hand when email isn't configured.

### `GET /trainer/clients/:clientId`
**Response:** `{ client (with stats), programmes: [{ _id, name, color, assignment, createdAt }] }` — programmes are the client's per-client copies, current first then past (newest first).

### `PATCH /trainer/clients/:clientId`
**Body:** any of `name, email, phone, goals, notes, status`, and
`billing: { plan?, rate?, currency?, sessionsRemaining? }` (manual tracking until
payments ship). Changing `email` on a not-yet-linked client re-issues the invite to the
new address (response adds `inviteUrl`, `emailSent`).

### `POST /trainer/clients/:clientId/invite`
(Re)send the client's invite: revokes any pending one and issues a new token.
**Response:** `201 { invite, inviteUrl, emailSent }`. **Errors:** `400` no email,
`409` already linked, `429` resent within 60 s.

### `DELETE /trainer/clients/:clientId/invite`
Revoke the pending invite. **Response:** `{ invite }`

`invite` on a client (list + detail) is the latest invite while unlinked:
`{ status: pending | expired | declined | revoked | accepted, sentAt, expiresAt }`, else `null`.

### `DELETE /trainer/clients/:clientId`
Archives (status `archived`); programmes and history are kept.

### `POST /trainer/clients/:clientId/programmes`
Assign a programme. **Body:** `{ programmeId }` (a non-archived workout List the
trainer owns). Deep-copies the List → sessions → exercises into a new List with
`assignment` set, the client as member, and the client as (accepted) assignee of
every copied task. The new copy becomes the client's **current** programme; any
previous current copy is set to `past` (`assignment.endedAt` = now). Sends the
client a `programme_assigned` notification (best-effort; a failed send doesn't
fail the request). `400` if the client has no linked account.
**Response:** `201 { list }`

### `PATCH /trainer/clients/:clientId/programmes/:listId`
Set a client copy's assignment status. **Body:** `{ status: 'current' | 'past' }`.
Making one `current` sets every other current copy of that client to `past`;
`past` stamps `endedAt` (kept if already set). `404` unless it is this trainer's
copy for this client.
**Response:** `{ list }`

### `GET /trainer/clients/:clientId/sessions/:sessionId`
One workout's breakdown — prescribed vs performed — for a session on one of this
trainer's copies (`404` otherwise). Built by `utils/sessionBreakdown.js`.
**Response:** `{ session: { _id, startTime, endTime, duration, status, overallRPE, notes, mood, sessionName, programmeName, programmeId }, totals: { volume, sets, reps, exercisesDone, exercisesTotal }, exercises: [{ id, label (A1…), name (performed), prescribedName (when swapped), section, setGroup, prescription: { sets, reps, rpe, tempo, restSeconds }, sets: [{ setNumber, weight, reps, rpe, completed }], status: done · skipped · not_logged, skipReason, notes, volume, topWeight }] }`

### `GET /trainer/clients/:clientId/progress?weeks=12`
Progress over the client's sessions on trainer-owned copies only (`weeks` 1–52).
**Response:** `{ summary: { completedSessions, sessionsLast30Days, lastSessionAt, averageRpe, totalVolume }, weekly: [{ weekStart, sessions, volume }], exercises: [{ name, points: [{ date, topWeight, topReps, volume, e1rm, reps }] }], recentSessions: [...] }`

### `GET /trainer/clients/:clientId/appointments`
**Response:** `{ appointments: Task[] }` (sorted by start).

### `POST /trainer/clients/:clientId/appointments`
**Body:** `{ startTime (ISO), durationMinutes? (5–600, default 60), kind? (session · assessment · check_in · consultation), title?, location?, notes? }`.
Creates a dated Task (`startTime` = `deadline` = start epoch-ms) assigned to trainer
and client, so it shows in both calendars and daily plans; it is also appended to
any daily plan that already exists for that date.
**Response:** `201 { appointment }`

### `DELETE /trainer/appointments/:taskId`
Cancels an appointment (owner only) and removes it from daily plans.

### `GET /programmes`
The trainer's template programmes (owned workout Lists without an assignment),
each with `sessionCount` and `assignedCount`.
**Response:** `{ programmes }`

### `POST /programmes/import?dryRun=`
Multipart: `file` (.xlsx, ≤ 5 MB), optional `name` (defaults to the filename minus
the leading client name). `dryRun=true` → `{ name, preview: { sessions, skippedSheets } }`
without writing. Otherwise creates the programme and any missing bank exercises.
**Response:** `201 { name, list, sessions, exercises, createdExercises, skippedSheets }` · `409` if a programme with that name exists · `422` if no sessions were found.
Sheet format: [trainer-portal → Recognised sheet format](../features/trainer-portal.md#recognised-sheet-format).

---

## Admin

Back-office user management ([admin-panel.md](../features/admin-panel.md)). Every route requires
`authenticate` + `requireAdmin` (`User.isAdmin`, set only by `scripts/setAdmin.js`); others get `403`.

### `GET /admin/users?search=&page=`
Newest first, 25 per page; `search` matches name or email (case-insensitive).
**Response:** `{ users: AdminUserSummary[], total, page, pageSize }`

### `GET /admin/users/:userId`
**Response:** `{ user, stats: { listsOwned, clients }, audit: AuditLogEntry[] }` (latest 50 changes).

### `PATCH /admin/users/:userId`
**Body:** any of `{ name, email, role: 'member' | 'coach', disabled: boolean, subscriptionStatus }`.
Any other field gets `400`. Disabling revokes sessions. Each change is written to `AuditLog`.
**Errors:** `400` editing your own account or an invalid value; `404` unknown user; `409` email in use.

---

## Impersonation (view as persona)

Admins view the app as a seeded persona ([personas.md](../development/personas.md#impersonation)).
Every route requires `authenticate` + `requireAdminOrImpersonating`: an admin, or a persona session
whose `impersonatedBy` admin is still an active admin (so they can hop between personas). Others get `403`.

### `GET /impersonation/personas`
**Response:** `{ personas: PersonaSummary[] }` (`_id, name, email, role`), accounts with
`User.isPersona` only, by name.

### `POST /impersonation/personas/:userId`
Starts a web session as that persona. The access and refresh tokens carry
`impersonatedBy: <admin id>` (kept on refresh), and an `AuditLog` row
(`action: 'user.impersonate'`, actor = the real admin) is written.
**Response:** `AuthResponse` (`{ user, accessToken, refreshToken }`).
**Errors:** `404` not a persona (real accounts can never be impersonated) or disabled.

---

## Health

### `GET /health`
`{ status: 'ok', timestamp }` — no auth required.

---

## Error Format

All errors return:
```json
{
  "error": "Human-readable message",
  "details": [{ "field": "email", "message": "Invalid format" }]
}
```

Standard HTTP status codes: `400` validation, `401` unauthenticated, `403` forbidden, `404` not found, `500` server error.
