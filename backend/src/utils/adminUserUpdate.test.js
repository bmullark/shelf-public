const { planAdminUserUpdate } = require('./adminUserUpdate');

const user = { _id: 'u1', name: 'Sam', email: 'sam@example.com', role: 'member', disabledAt: null };

describe('planAdminUserUpdate', () => {
  it('records only real changes', () => {
    const plan = planAdminUserUpdate(user, { name: 'Sam', role: 'coach' }, 'admin');
    expect(plan.set).toEqual({ name: 'Sam', role: 'coach' });
    expect(plan.changes).toEqual({ role: { from: 'member', to: 'coach' } });
  });

  it('normalises email and validates input', () => {
    expect(planAdminUserUpdate(user, { email: ' New@Example.com ' }, 'admin').set.email).toBe('new@example.com');
    expect(() => planAdminUserUpdate(user, { email: 'nope' }, 'admin')).toThrow(/Invalid email/);
    expect(() => planAdminUserUpdate(user, { role: 'admin' }, 'admin')).toThrow(/role/);
    expect(() => planAdminUserUpdate(user, { name: ' ' }, 'admin')).toThrow(/Name/);
  });

  it('refuses fields outside the allow-list, including admin rights and passwords', () => {
    expect(() => planAdminUserUpdate(user, { isAdmin: true }, 'admin')).toThrow(/Not editable: isAdmin/);
    expect(() => planAdminUserUpdate(user, { password: 'x' }, 'admin')).toThrow(/Not editable: password/);
  });

  it('sets the coach payment status manually until payments are integrated', () => {
    const plan = planAdminUserUpdate({ ...user, subscription: { status: 'none' } }, { subscriptionStatus: 'active' }, 'admin');
    expect(plan.set).toEqual({ 'subscription.status': 'active' });
    expect(plan.changes).toEqual({ subscriptionStatus: { from: 'none', to: 'active' } });
    expect(() => planAdminUserUpdate(user, { subscriptionStatus: 'free' }, 'admin')).toThrow(/subscription/);
  });

  it('stops admins editing their own account', () => {
    expect(() => planAdminUserUpdate(user, { disabled: true }, 'u1')).toThrow(/own account/);
  });

  it('disabling sets disabledAt and revokes sessions; re-enabling clears it', () => {
    const disable = planAdminUserUpdate(user, { disabled: true }, 'admin');
    expect(disable.set.disabledAt).toBeInstanceOf(Date);
    expect(disable.revokeSessions).toBe(true);
    expect(disable.changes.disabled).toEqual({ from: false, to: true });

    const enable = planAdminUserUpdate({ ...user, disabledAt: new Date() }, { disabled: false }, 'admin');
    expect(enable.set.disabledAt).toBeNull();
    expect(enable.revokeSessions).toBe(false);
  });
});
