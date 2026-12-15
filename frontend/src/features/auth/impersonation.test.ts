import type { User } from '@indy-kitty/shared';
import reducer, {
  logout,
  selectCanSwitchPersona,
  selectImpersonator,
  setCredentials,
  startImpersonation,
  stopImpersonation,
} from './authSlice';

const user = (name: string, extra: Partial<User> = {}) => ({ _id: name, name, ...extra }) as User;
const session = (name: string, extra: Partial<User> = {}) => ({ user: user(name, extra), accessToken: `${name}-a`, refreshToken: `${name}-r` });

const signedInAdmin = () => reducer(undefined, setCredentials(session('admin', { isAdmin: true })));

beforeEach(() => localStorage.clear());

describe('persona impersonation', () => {
  it('parks the admin session once and switches between personas', () => {
    let state = reducer(signedInAdmin(), startImpersonation(session('claire')));
    state = reducer(state, startImpersonation(session('dana')));
    expect(state.user?.name).toBe('dana');
    expect(state.accessToken).toBe('dana-a');
    expect(state.impersonator?.user.name).toBe('admin');
    expect(JSON.parse(localStorage.getItem('impersonator') as string).accessToken).toBe('admin-a');
    expect(selectImpersonator({ auth: state })?.name).toBe('admin');
    expect(selectCanSwitchPersona({ auth: state })).toBe(true);
  });

  it('restores the admin session on stop', () => {
    let state = reducer(signedInAdmin(), startImpersonation(session('claire')));
    state = reducer(state, stopImpersonation());
    expect(state.user?.name).toBe('admin');
    expect(state.refreshToken).toBe('admin-r');
    expect(state.impersonator).toBeNull();
    expect(localStorage.getItem('impersonator')).toBeNull();
    expect(localStorage.getItem('accessToken')).toBe('admin-a');
  });

  it('forgets everything on logout and never lets non-admins switch', () => {
    const state = reducer(reducer(signedInAdmin(), startImpersonation(session('claire'))), logout());
    expect(state.impersonator).toBeNull();
    expect(localStorage.getItem('impersonator')).toBeNull();
    const member = reducer(undefined, setCredentials(session('sam')));
    expect(selectCanSwitchPersona({ auth: member })).toBe(false);
  });
});
