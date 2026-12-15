import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../app/hooks';
import { selectIsCoach } from '../features/auth/authSlice';

// Trainer pages pull in recharts + dnd-kit; split them out of the main bundle.
const PAGES = {
  ExerciseBank: lazy(() => import('../pages/ExerciseBank').then((m) => ({ default: m.ExerciseBank }))),
  Programmes: lazy(() => import('../pages/Programmes').then((m) => ({ default: m.Programmes }))),
  ProgrammeBuilder: lazy(() => import('../pages/ProgrammeBuilder').then((m) => ({ default: m.ProgrammeBuilder }))),
  ProgrammeImport: lazy(() => import('../pages/ProgrammeImport').then((m) => ({ default: m.ProgrammeImport }))),
  Clients: lazy(() => import('../pages/Clients').then((m) => ({ default: m.Clients }))),
  ClientDetail: lazy(() => import('../pages/ClientDetail').then((m) => ({ default: m.ClientDetail }))),
  ClientSession: lazy(() => import('../pages/ClientSession').then((m) => ({ default: m.ClientSession }))),
};

export const CoachingRoute = ({ page }: { page: keyof typeof PAGES }) => {
  const isCoach = useAppSelector(selectIsCoach);
  const Page = PAGES[page];
  // Coaching is only for coach accounts (created or upgraded via /coach/signup).
  if (!isCoach) return <Navigate to="/coach/signup" replace />;
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  );
};
