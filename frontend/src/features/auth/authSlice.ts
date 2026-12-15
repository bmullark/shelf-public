import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { AuthState, User, AuthResponse, TokenResponse } from '@indy-kitty/shared';

/** The admin's own session, parked while they view the app as a persona. */
type Impersonator = Pick<AuthResponse, 'user' | 'accessToken' | 'refreshToken'>;
type WebAuthState = AuthState & { impersonator: Impersonator | null };

const IMPERSONATOR_KEY = 'impersonator';

const loadImpersonator = (): Impersonator | null => {
  try {
    const raw = localStorage.getItem(IMPERSONATOR_KEY);
    return raw ? (JSON.parse(raw) as Impersonator) : null;
  } catch {
    return null;
  }
};

const persistSession = (s: Impersonator) => {
  localStorage.setItem('accessToken', s.accessToken);
  localStorage.setItem('refreshToken', s.refreshToken);
  localStorage.setItem('user', JSON.stringify(s.user));
};

// Load initial state from localStorage
const loadAuthState = (): Partial<AuthState> => {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;

    return {
      user,
      accessToken,
      refreshToken,
      isAuthenticated: !!accessToken,
    };
  } catch {
    return {};
  }
};

const persistedState = loadAuthState();

const initialState: WebAuthState = {
  user: persistedState.user || null,
  accessToken: persistedState.accessToken || null,
  refreshToken: persistedState.refreshToken || null,
  isAuthenticated: persistedState.isAuthenticated || false,
  isLoading: false,
  error: null,
  showUnauthorizedModal: false,
  impersonator: loadImpersonator(),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action: PayloadAction<AuthResponse>) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      state.isAuthenticated = true;
      state.error = null;

      // Persist to localStorage
      localStorage.setItem('accessToken', action.payload.accessToken);
      localStorage.setItem('refreshToken', action.payload.refreshToken);
      localStorage.setItem('user', JSON.stringify(action.payload.user));
    },
    setTokens: (state, action: PayloadAction<TokenResponse>) => {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;

      localStorage.setItem('accessToken', action.payload.accessToken);
      localStorage.setItem('refreshToken', action.payload.refreshToken);
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      localStorage.setItem('user', JSON.stringify(action.payload));
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    /** View the app as a persona; the first switch parks the admin's own session. */
    startImpersonation: (state, action: PayloadAction<AuthResponse>) => {
      if (!state.impersonator && state.user && state.accessToken && state.refreshToken) {
        state.impersonator = { user: state.user, accessToken: state.accessToken, refreshToken: state.refreshToken };
        localStorage.setItem(IMPERSONATOR_KEY, JSON.stringify(state.impersonator));
      }
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;
      persistSession(action.payload);
    },
    /** Back to the admin's own session. */
    stopImpersonation: (state) => {
      if (!state.impersonator) return;
      state.user = state.impersonator.user;
      state.accessToken = state.impersonator.accessToken;
      state.refreshToken = state.impersonator.refreshToken;
      persistSession(state.impersonator);
      state.impersonator = null;
      localStorage.removeItem(IMPERSONATOR_KEY);
    },
    logout: (state) => {
      state.impersonator = null;
      localStorage.removeItem(IMPERSONATOR_KEY);
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.error = null;
      state.showUnauthorizedModal = false;

      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
    showUnauthorizedModal: (state) => {
      state.showUnauthorizedModal = true;
      state.impersonator = null;
      localStorage.removeItem(IMPERSONATOR_KEY);
      // Also clear auth state
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;

      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    },
    hideUnauthorizedModal: (state) => {
      state.showUnauthorizedModal = false;
    },
  },
});

export const {
  setCredentials,
  setTokens,
  setUser,
  setLoading,
  setError,
  logout,
  startImpersonation,
  stopImpersonation,
  showUnauthorizedModal,
  hideUnauthorizedModal,
} = authSlice.actions;
export default authSlice.reducer;

/** Coaches see the trainer portal (Clients · Programmes · Exercises) and land on /clients. */
export const selectIsCoach = (state: { auth: AuthState }) => state.auth.user?.role === 'coach';
/** Back-office staff (set only by the setAdmin CLI script; the API enforces it too). */
export const selectIsAdmin = (state: { auth: AuthState }) => state.auth.user?.isAdmin === true;
/** The admin viewing the app as a persona, or null. */
export const selectImpersonator = (state: { auth: WebAuthState }) => state.auth.impersonator?.user ?? null;
/** Admins, and admins currently viewing as a persona, can switch persona. */
export const selectCanSwitchPersona = (state: { auth: WebAuthState }) =>
  state.auth.user?.isAdmin === true || state.auth.impersonator !== null;
export const selectLandingPath = (state: { auth: AuthState }) => (selectIsCoach(state) ? '/clients' : '/overview');
