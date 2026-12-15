# Trainer → Client Invites

> Status: **implemented** (2026-12-01, UX review phase B). Current behaviour is documented in
> [trainer-portal.md → Client invites](../features/trainer-portal.md#client-invites); this page is kept as the design record.
> Deviation: declining leaves the client `invited` with invite status `declined`, so the trainer can see it and resend, rather than archiving.
> Builds on: [Invitations](../features/invitations.md) (token `Invitation` model,
> Resend email, signup redemption) · [Trainer Portal](../features/trainer-portal.md).
> Related: [User onboarding](user-onboarding.md).

## Problem

Today `POST /trainer/clients` links a client **immediately** when their email
matches an existing account (no consent), and does nothing at all for emails with
no account — the trainer has to tell the client to sign up by hand. Before real
trainers use the portal, adding a client must send an invite the client accepts.

## Goal

When a trainer adds a client:

1. **Existing account** → the client gets an **in-app notification** and an
   **email** ("Jim Ryan wants to coach you"). The relationship stays `invited`
   until they accept; the trainer cannot assign programmes, see progress or book
   appointments until then.
2. **No account** → the client gets an **email with a signup link**. Signing up
   through that link creates the account **and** surfaces the trainer invite as
   part of onboarding, so accepting is one tap — no separate hunt for it.
3. Declining (or the trainer revoking) archives the relationship; nothing was
   shared.

## Design

Reuse Track A rather than build a parallel invite system.

### Data

- `Invitation.type` gains `trainer`; new field `trainerClient` (ObjectId →
  `TrainerClient`). Token, channel, expiry, status semantics unchanged.
- `TrainerClient.status` already has `invited · active · archived`. `create` no
  longer links on email match — it always creates `invited` + an `Invitation`
  (`recipient` resolved if the email belongs to a user).
- `TrainerClient.clientUser` is set **only on acceptance**.

### Backend

| Step | Where |
|---|---|
| Create invitation + send email on client create | `trainerClientController.create` → `invitationService.createInvitation({ type: 'trainer', … })` |
| Email template (existing user vs sign-up variants) | `utils/emailService.js` — new `sendTrainerInviteEmail` |
| In-app notification for existing users | `notificationService` — new `trainer_invitation` type (inApp + push), deep-links to the accept screen |
| Redemption | `invitationService.redeemInvitation` — `trainer` branch: set `clientUser`, `status: 'active'`, add trainer as contact |
| Decline / revoke | `POST /invitations/:token/decline` (exists) → archive relationship; trainer "Revoke" on client page → `Invitation.status = revoked` |
| Resend | `POST /trainer/clients/:id/resend-invite` (rate-limited) |
| Gate | `requireLinked` in `trainerProgrammeController` already blocks unlinked clients; appointments controller uses the same check |

Signup with `inviteToken` already calls `redeemInvitationSafe`, so the
no-account path works once the `trainer` branch exists. For onboarding we
**do not auto-accept** a trainer invite on signup (unlike contact invites):
register records the token as a pending invite, and onboarding shows it for an
explicit Accept — consent stays explicit.

### Clients (mobile + web)

- `InviteAcceptScreen` renders the trainer variant: trainer name/avatar, what
  they will be able to see ("workouts on programmes they assign you"), Accept /
  Decline.
- Notification tap → same screen.
- Web client page: `invited` clients show "Invite sent · Resend · Revoke"
  instead of programme/progress cards.
- Onboarding step "Your coach" (see [user-onboarding.md](user-onboarding.md)).

### Edge cases

- Email typo → trainer can edit email on an `invited` client; re-issues the token.
- Client signs up with a **different** email than invited → token still redeems
  (the token, not the email, is the credential).
- Invite expires (30 days) → client card shows "Expired · Resend".
- Same client invited by two trainers → two independent relationships; fine.

## Tests

- `invitationService` trainer redemption (unit): sets `clientUser`, status, idempotent.
- `trainerClientController.create` no longer links on email match.
- Email service: correct variant per recipient existence; no-op without `RESEND_API_KEY`.
- Mobile: `InviteAcceptScreen` trainer variant render + accept/decline.

## To do

- [x] `Invitation.type: 'trainer'` + `trainerClient` field
- [x] Stop auto-linking in `trainerClientController.create`
- [x] `sendTrainerInviteEmail` (two variants)
- [x] `trainer_invitation` notification type
- [x] Redemption branch + decline/revoke/resend
- [x] Trainer variant of `InviteAcceptScreen`
- [x] Web: invited-state client card + client page
- [ ] Onboarding "Your coach" step (depends on [user-onboarding.md](user-onboarding.md))
- [ ] Hosted Universal/App Links so email links open the app (Track A follow-up)
