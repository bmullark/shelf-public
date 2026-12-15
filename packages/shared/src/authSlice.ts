import { createSlice, PayloadAction, createAsyncThunk } from '@reduxjs/toolkit';
import type { AuthState, User, AuthResponse, TokenResponse } from './types';
import { storage } from './storage';

// Async thunk to load initial state
export const loadInitialAuthState = createAsyncThunk(
  'auth/loadInitialState',
  async () => {
    try {
      const accessToken = await storage.getItem('accessToken');
      const refreshToken = await storage.getItem('refreshToken');
      const userStr = await storage.getItem('user');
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
  }
);

const initialState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,
  showUnauthorizedModal: false,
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

      // Persist to storage (async - fire and forget)
      storage.setItem('accessToken', action.payload.accessToken);
      storage.setItem('refreshToken', action.payload.refreshToken);
      storage.setItem('user', JSON.stringify(action.payload.user));
    },
    setTokens: (state, action: PayloadAction<TokenResponse>) => {
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken;

      storage.setItem('accessToken', action.payload.accessToken);
      storage.setItem('refreshToken', action.payload.refreshToken);
    },
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      storage.setItem('user', JSON.stringify(action.payload));
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
      state.isLoading = false;
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.error = null;
      state.showUnauthorizedModal = false;

      storage.removeItem('accessToken');
      storage.removeItem('refreshToken');
      storage.removeItem('user');
    },
    showUnauthorizedModal: (state) => {
      state.showUnauthorizedModal = true;
      // Also clear auth state
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;

      storage.removeItem('accessToken');
      storage.removeItem('refreshToken');
      storage.removeItem('user');
    },
    hideUnauthorizedModal: (state) => {
      state.showUnauthorizedModal = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadInitialAuthState.fulfilled, (state, action) => {
      state.user = action.payload.user || null;
      state.accessToken = action.payload.accessToken || null;
      state.refreshToken = action.payload.refreshToken || null;
      state.isAuthenticated = action.payload.isAuthenticated || false;
    });
  },
});

export const {
  setCredentials,
  setTokens,
  setUser,
  setLoading,
  setError,
  logout,
  showUnauthorizedModal,
  hideUnauthorizedModal,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
export default authSlice.reducer;
