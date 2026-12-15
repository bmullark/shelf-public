import type { AuthState, User } from '@indy-kitty/shared';
import { selectIsAdmin, selectIsCoach, selectLandingPath } from './authSlice';

const state = (role?: User['role']) => ({ auth: { user: role ? ({ role } as User) : null } as AuthState });

describe('coach selectors', () => {
  it('lands coaches on Clients and everyone else on Overview', () => {
    expect(selectIsCoach(state('coach'))).toBe(true);
    expect(selectLandingPath(state('coach'))).toBe('/clients');
    expect(selectIsCoach(state('member'))).toBe(false);
    expect(selectLandingPath(state())).toBe('/overview');
  });

  it('only treats an explicit isAdmin flag as admin', () => {
    expect(selectIsAdmin({ auth: { user: { isAdmin: true } as User } as AuthState })).toBe(true);
    expect(selectIsAdmin(state('coach'))).toBe(false);
  });
});
