import { useEffect } from 'react';
import { useGetProfileQuery } from '@indy-kitty/shared';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { setUser } from '../features/auth/authSlice';

/**
 * Keeps the persisted auth user in step with the server (e.g. a role set on
 * another device), so role-gated navigation is right after a reload.
 */
export function useSyncProfile() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { data } = useGetProfileQuery(undefined, { skip: !isAuthenticated });

  useEffect(() => {
    if (data?.user) dispatch(setUser(data.user));
  }, [data, dispatch]);
}
