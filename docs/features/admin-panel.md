# Admin Panel & Coach Accounts

> Status: **implemented** (2026-12-01, branch `feat/ux-trainer-onboarding`).
> Related: [Trainer Portal](trainer-portal.md) · [API reference](../architecture/api-reference.md#admin)

## Account levels on the user document

| Field | Values | Set by |
|---|---|---|
| `User.role` | `member` (default) · `coach` | **Coach signup** (`/coach/signup`) or an **admin**. Never by the user's own profile update. |
| `User.subscription.status` | `none` · `trialing` · `active` · `past_due` · `cancelled` | An **admin**, by hand, until payments are integrated. `provider`, `externalCustomerId` and `currentPeriodEnd` are reserved for Stripe. |
| `User.isAdmin` | boolean | **Only** `node src/scripts/setAdmin.js <email> [--revoke]` on the server. No API sets it. |
| `User.disabledAt` | date or null | An admin. A disabled account can't sign in, refresh or use an existing token (`authenticate` rejects it). Disabling also clears refresh and push tokens. |

`subscription.status` is **not enforced yet**. When payments ship, coaching access should
require `trialing | active`, and the coach signup form gains a payment step.

## Coach signup (web)

`/coach/signup` → `POST /auth/register` with `role: 'coach'` (no separate endpoint).

- **New email**: creates a coach account (same default lists as a normal signup).
- **Existing email**: tick "I already use Shelf". The account is upgraded to coach **only
  if the password matches** (it proves ownership, and the response is a normal login). A
  wrong password gets `401` and nothing changes.
- Signed-in members who open a coaching URL are redirected here. Login and Signup pages
  link to it ("Personal trainer? Create a coach account").
- Coaches land on `/clients`. The Coaching nav (Clients · Programmes · Exercises) is shown only
  to `role: 'coach'`.

## Admin panel (web)

`/admin` (user list: search, pagination, type, payment, status) and `/admin/users/:id` (edit
name, email, account type, payment status; disable or re-enable; usage counts; change history).
It's reached from the profile menu, which shows an **Admin** link only for admins.

### Security model

An internal back-office is standard practice. These are the rules it follows:

1. **Least privilege**: an allow-list of editable fields (`name, email, role, disabled,
   subscriptionStatus`). Passwords, tokens and `isAdmin` are not editable, so an admin can't see
   a password, set one, or create another admin.
2. **Server-side enforcement**: every `/api/admin/*` route runs `authenticate` + `requireAdmin`.
   The web `AdminRoute` guard only hides the pages.
3. **Out-of-band grant**: admin rights need shell access to the server (`setAdmin.js`).
4. **No self-edits**: admins can't edit their own account in the panel (avoids self-lockout and
   self-escalation).
5. **Audit trail**: every change writes an append-only `AuditLog` (`actor`, `target`,
   `changes {field: {from, to}}`, `ip`), shown on the user page.
6. **Session revocation**: disabling clears refresh and push tokens, and `authenticate`
   checks `disabledAt` on every request (mobile access tokens live 30 days).
7. **View as persona, never as a customer**: the sidebar's *View as* switcher
   ([personas.md](../development/personas.md#impersonation)) only reaches `User.isPersona`
   accounts, which only the seed script creates. Each switch is audited
   (`user.impersonate`) and the persona tokens name the real admin.

### Recommended before real customer data

- MFA for admin accounts, and rate limiting on `/auth/*` and `/admin/*`.
- Log admin **reads** of user records too (GDPR accountability), not just writes.
- A password-reset **email** flow, so support can help locked-out users without touching
  passwords.
- Optionally restrict `/admin` by IP or put it behind a VPN.
