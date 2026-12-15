import { configureStore } from '@reduxjs/toolkit';
import { api, authReducer, setApiBaseUrl } from '@indy-kitty/shared';
import { config } from '../config/env';

// Set API base URL before creating store
setApiBaseUrl(config.API_URL);

export const store = configureStore({
  reducer: {
    [api.reducerPath]: api.reducer,
    auth: authReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
