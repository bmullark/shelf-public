import { describeChanges, subscriptionLabel } from './format';

describe('admin formatting', () => {
  it('labels payment status', () => {
    expect(subscriptionLabel('active')).toBe('Paid');
    expect(subscriptionLabel(undefined)).toBe('No plan');
  });

  it('describes audited changes in plain words', () => {
    expect(
      describeChanges({
        changes: { role: { from: 'member', to: 'coach' }, disabled: { from: false, to: true }, subscriptionStatus: { from: 'none', to: 'past_due' } },
      })
    ).toBe('Account type: member → coach; Disabled: no → yes; Payment status: No plan → Payment overdue');
  });
});
