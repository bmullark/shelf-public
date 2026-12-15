import { configureStore, createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit';
import { api, setApiBaseUrl } from '@indy-kitty/shared';
import authReducer, { logout, showUnauthorizedModal, startImpersonation, stopImpersonation } from '../features/auth/authSlice';

setApiBaseUrl(process.env.REACT_APP_API_URL || 'http://localhost:5000/api');

// Drop every cached response whenever the signed-in account changes, so the next
// account (or persona) never sees the last one's data.
const clearCacheOnLogout = createListenerMiddleware();
clearCacheOnLogout.startListening({
  matcher: isAnyOf(logout, showUnauthorizedModal, startImpersonation, stopImpersonation),
  effect: (_action, api_) => {
    api_.dispatch(api.util.resetApiState());
  },
});

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(clearCacheOnLogout.middleware).concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
