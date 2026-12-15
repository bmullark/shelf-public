import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { selectLandingPath } from '../features/auth/authSlice';

export const ProtectedRoute = () => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
};

export const PublicRoute = () => {
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const landingPath = useAppSelector(selectLandingPath);
  const location = useLocation();

  if (isAuthenticated) {
    const from = (location.state as { from?: Location })?.from?.pathname || landingPath;
    return <Navigate to={from} replace />;
  }

  return <Outlet />;
};

/** `/` → the coach's Clients page, or Home for everyone else. */
export const LandingRedirect = () => {
  const landingPath = useAppSelector(selectLandingPath);
  return <Navigate to={landingPath} replace />;
};
