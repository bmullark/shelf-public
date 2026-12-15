# Invitations, Contacts & Groups

How people connect on Shelf: adding contacts, joining groups, and inviting people who **haven't signed up yet**. Also the home for the planned group **cost-splitting** (Splitwise-style) feature.

Related: [API Reference — Invitations](../architecture/api-reference.md#invitations) · [Notifications](notifications.md) · [Task & List System](task-list-system.md)

---

## Concepts

- **Contact** — a reciprocal `User.contacts[]` link. Created when a `contact_invitation` is accepted, or when a shared **Invitation** link is redeemed.
- **Group** — a named collection of people (`Group.users/admins/owner`). Scopes shared lists. (Group ≠ List — see CLAUDE.md.)
- **Invitation** (`backend/src/models/Invitation.js`) — a **token-based**, shareable invite that can target someone with no account. This is the key primitive that unlocks pre-signup invites; a `contact_invitation` Notification only works between existing users.

### Invitation model
| Field | Notes |
|---|---|
| `token` | opaque, url-safe, unique — drives the link/QR |
| `type` | `contact` \| `group` \| `trainer` (coach → client, see [trainer-portal.md](trainer-portal.md#client-invites)) |
| `channel` | `link` \| `email` \| `qr` \| `in_app` |
| `invitedBy` | inviter `User` |
| `group` | for group invites |
| `trainerClient` | for trainer invites: the `TrainerClient` linked on accept |
| `email` / `phone` | optional target; `email` resolves to `recipient` if a user exists |
| `recipient` | resolved existing user, if any |
| `status` | `pending` \| `accepted` \| `declined` \| `expired` \| `revoked` |
| `acceptedBy` | redeemer |
| `expiresAt` | default +30 days |

---

## Redemption flow

```
Share sheet / QR  →  shelf://invite/<token>
                         │
                 InviteAcceptScreen  ── GET /invitations/:token (public preview)
                         │
          ┌──────────────┴───────────────┐
   signed in                        not signed in
          │                               │
 POST /invitations/:token/accept   Signup { inviteToken }
   (add contact / join group)        → register redeems token
```

- **Deep link:** `shelf://invite/<token>` (scheme set in `mobile/app.config.ts`; React Navigation `linking` config in `AppNavigator.tsx`). `InviteAccept` is registered in **both** the authenticated and unauthenticated stacks.
- **Signup redemption:** `register` accepts an optional `inviteToken` and calls `attachInvitationAtSignup` (best-effort, never blocks account creation): contact/group invites are redeemed; **trainer** invites are only attached (`recipient` set) so consent stays explicit. The client accepts from Today (`GET /invitations/pending`).
- **Decline:** `POST /invitations/:token/decline` (used by the trainer variant of `InviteAcceptScreen`).
- Redemption logic lives in `backend/src/utils/invitationService.js` and is shared by the accept endpoint and signup.

---

## Roadmap

Two independent tracks share the Groups foundation.

### Track A — Invitations & contacts
- **Phase 0 — Foundations ✅** — `Invitation` model, public preview + accept endpoints, deep-linking, `InviteAcceptScreen`, signup-with-token.
- **Phase 1 — Invite links ✅** — "Invite by link" (contacts) and group "Link" buttons open the native share sheet. No external services.
- **Phase 2 — Email invites ✅** — `backend/src/utils/emailService.js` around **Resend**; wired the `notificationService` email path, invite emails for `POST /invitations` (email target), and the unknown-email path in `inviteContactByEmail` (now creates + emails a pre-signup invitation instead of 404). Degrades to a logged no-op when `RESEND_API_KEY` is unset.
- **Phase 3 — Phone contact sync ✅** — `expo-contacts` reads the address book; `mobile/src/utils/contactDiscovery.ts` normalises + SHA-256-hashes each email/phone (`expo-crypto`) and `POST /users/discover` matches them against `User.emailHash`/`User.phoneHash` (kept in sync by a pre-save hook; backfill via `scripts/backfillContactHashes.js`). The `Find contacts` flow (`ContactSyncScreen` + `contact-sync/` components, reached from `ContactsScreen`) shows "On Shelf → Add" vs "Invite to Shelf → share link." Only opaque digests leave the device — raw contacts are never uploaded or stored. Email is the reliable key; phone matching is best-effort (last-9-digit NSN). Hashing/normalisation **must stay identical** between `contactDiscovery.ts` and `backend/src/utils/contactHash.js`.
- **Phase 4 — QR codes** — render the invite link with `react-native-qrcode-svg` (uses existing `react-native-svg`); scanning later via `expo-camera`.

**Email config (Phase 2):** set `RESEND_API_KEY` and `EMAIL_FROM` (e.g. `Shelf <invites@yourdomain>`); until a domain is verified in Resend, the default `onboarding@resend.dev` sender only delivers to your own account email. `APP_NAME` customises copy. Unset key ⇒ emails are skipped (logged), never fatal.

**Known follow-ups:** custom-scheme links only work when the app is installed — add hosted Universal/App Links (`apple-app-site-association` + `assetlinks.json` + web landing page). Redeem-after-**login** (not just signup) for existing users who open a link while logged out.

### Track B — Group cost-splitting (Splitwise-style) — planned
> **Status:** C1 (ledger core), C2 (expenses UI) and C3 (settle up) are built on **web** (the kitty on `/groups/:id`, [web dashboard W4](web-dashboard.md#phases)) and on **mobile** (the Kitty tab of `GroupDetailScreen`, W4c). C4 is still to do. The anchor name is kept so links keep working.

Balances are **always derived** from an immutable ledger of expenses + settlements.

- **Models (built):** `Expense { group, description, amount (integer minor units), currency, paidBy, splitType: equal|exact, participants:[{ user, owed }], category, date, createdBy, voidedAt }`, `Settlement { group, from, to, amount, currency, method, date, createdBy, voidedAt }`, `Group.defaultCurrency` (default `EUR`). Percentage/shares splits are C4. Fields: [data-models.md](../architecture/data-models.md#expense-and-settlement-group-kitty).
- **Money rules:** integer minor units only (no floats); splits must sum to the total (equal-split distributes the rounding remainder deterministically); single currency per expense (conversion out of scope for v1).
- **Endpoints (built):** `GET /groups/:id/balances`, expenses list/create/void, settlements list/create ([api-reference](../architecture/api-reference.md#cost-splitting-ledger)). Maths in `backend/src/utils/ledger.js`. Expenses are voided, never edited or deleted.
- **Mobile (built):** `GroupDetailScreen` has Kitty · People · Lists tabs (`mobile/src/components/group-detail/`). The Kitty tab is `KittySection`: `BalanceSummaryCard` (where you stand, balances, suggested payments), a feed of `ExpenseListItem`s, `AddExpenseSheet` over `ExpenseFormProvider`/`useExpenseForm` (Context + `useReducer`, mirroring `task-form/`; `PaidByPicker`, `SplitTypeSelector`, `ExpenseShareRows`) and `SettleUpSheet`. The draft reducer, validation and wording (`expenseReducer`, `toExpenseInput`, `balanceText`…) live in `packages/shared/src/utils/ledger.ts`, shared with web.
- **Phases:** C1 ledger core → C2 expenses UI → C3 settle up → C4 polish (percentage/shares, categories).
