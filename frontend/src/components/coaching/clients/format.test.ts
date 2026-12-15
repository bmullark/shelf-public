import { relativeDay, initials, formatMoney, formatDateRange, clientStatusLabel } from './format';

describe('client formatting', () => {
  const now = new Date(2026, 10, 18, 12);

  it('describes recent days relatively', () => {
    expect(relativeDay(new Date(2026, 10, 18, 8).toISOString(), now)).toBe('Today');
    expect(relativeDay(new Date(2026, 10, 17, 20).toISOString(), now)).toBe('Yesterday');
    expect(relativeDay(new Date(2026, 10, 15).toISOString(), now)).toBe('3 days ago');
    expect(relativeDay(null, now)).toBe('—');
  });

  it('builds initials from up to two names', () => {
    expect(initials('Brian Mullarkey')).toBe('BM');
    expect(initials('alex')).toBe('A');
  });

  it('formats minor currency units', () => {
    expect(formatMoney(4500, 'EUR')).toMatch(/45/);
    expect(formatMoney(null, 'EUR')).toBe('—');
  });

  it('formats programme date ranges', () => {
    expect(formatDateRange('2026-06-03T12:00:00Z', '2026-11-18T12:00:00Z')).toMatch(/2026.*–.*2026/);
    expect(formatDateRange('2026-06-03T12:00:00Z', null)).not.toMatch(/–/);
    expect(formatDateRange(null, null)).toBe('');
  });
});

describe('clientStatusLabel', () => {
  const base = { clientUser: null, status: 'invited' as const, email: 'sam@example.com', invite: null };
  const invite = (status: 'pending' | 'expired' | 'declined') => ({ status, sentAt: '', expiresAt: '' });

  it('follows the invite until the client accepts', () => {
    expect(clientStatusLabel({ ...base, invite: invite('pending') })).toBe('Invite sent');
    expect(clientStatusLabel({ ...base, invite: invite('expired') })).toBe('Invite expired');
    expect(clientStatusLabel({ ...base, invite: invite('declined') })).toBe('Invite declined');
    expect(clientStatusLabel(base)).toBe('Not invited');
    expect(clientStatusLabel({ ...base, email: null })).toBe('No email');
  });

  it('shows linked and archived clients plainly', () => {
    expect(clientStatusLabel({ ...base, clientUser: { _id: 'u', name: 'Sam', email: '' }, status: 'active' })).toBe('Active');
    expect(clientStatusLabel({ ...base, status: 'archived' })).toBe('Archived');
  });
});
