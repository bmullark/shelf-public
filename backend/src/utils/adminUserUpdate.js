// Pure planning for an admin edit of a user account: which fields change and how.
// Kept separate from the controller so the rules are unit-tested.

const EDITABLE = ['name', 'email', 'role', 'disabled', 'subscriptionStatus'];
const ROLES = ['member', 'coach'];
const SUBSCRIPTION_STATUSES = ['none', 'trialing', 'active', 'past_due', 'cancelled'];

class AdminUpdateError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/**
 * Returns `{ set, changes, revokeSessions }` for applying `body` to `user`.
 * Rules: only name/email/role/disabled/subscriptionStatus are editable; admins can't edit their own
 * account here (prevents self-lockout and self-escalation); disabling revokes sessions.
 */
function planAdminUserUpdate(user, body, actorId) {
  if (user._id.toString() === actorId.toString()) {
    throw new AdminUpdateError(400, 'Edit your own account from Settings, not the admin panel');
  }
  const unknown = Object.keys(body).filter((k) => !EDITABLE.includes(k));
  if (unknown.length) throw new AdminUpdateError(400, `Not editable: ${unknown.join(', ')}`);

  const set = {};
  const changes = {};
  const record = (field, from, to) => {
    if (from === to) return;
    changes[field] = { from, to };
  };

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name || name.length > 100) throw new AdminUpdateError(400, 'Name must be 1-100 characters');
    record('name', user.name, name);
    set.name = name;
  }
  if (body.email !== undefined) {
    const email = String(body.email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AdminUpdateError(400, 'Invalid email');
    record('email', user.email, email);
    set.email = email;
  }
  if (body.role !== undefined) {
    if (!ROLES.includes(body.role)) throw new AdminUpdateError(400, "role must be 'member' or 'coach'");
    record('role', user.role, body.role);
    set.role = body.role;
  }
  if (body.subscriptionStatus !== undefined) {
    if (!SUBSCRIPTION_STATUSES.includes(body.subscriptionStatus)) {
      throw new AdminUpdateError(400, 'Invalid subscription status');
    }
    record('subscriptionStatus', user.subscription?.status ?? 'none', body.subscriptionStatus);
    set['subscription.status'] = body.subscriptionStatus;
  }
  let revokeSessions = false;
  if (body.disabled !== undefined) {
    const wasDisabled = Boolean(user.disabledAt);
    const disable = Boolean(body.disabled);
    record('disabled', wasDisabled, disable);
    if (disable !== wasDisabled) {
      set.disabledAt = disable ? new Date() : null;
      revokeSessions = disable;
    }
  }

  return { set, changes, revokeSessions };
}

module.exports = { planAdminUserUpdate, AdminUpdateError };
