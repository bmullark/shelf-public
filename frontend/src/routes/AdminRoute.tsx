import { Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { selectIsAdmin } from '../features/auth/authSlice';

/** Hides the admin pages from non-admins. The API enforces the same check server-side. */
export const AdminRoute = () => {
  const isAdmin = useAppSelector(selectIsAdmin);
  return isAdmin ? <Outlet /> : <Navigate to="/home" replace />;
};
