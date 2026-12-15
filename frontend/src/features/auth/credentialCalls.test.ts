import { isCredentialCall } from '@indy-kitty/shared';

describe('isCredentialCall', () => {
  it('treats sign-in and sign-up as credential checks, not sessions', () => {
    expect(isCredentialCall({ url: '/auth/login' })).toBe(true);
    expect(isCredentialCall('/auth/register')).toBe(true);
    expect(isCredentialCall('/auth/me')).toBe(false);
    expect(isCredentialCall({ url: '/auth/refresh' })).toBe(false);
    expect(isCredentialCall('/lists')).toBe(false);
  });
});
