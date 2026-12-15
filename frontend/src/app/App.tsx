import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Provider, useSelector, useDispatch } from 'react-redux';
import { ThemeController } from '@indy-kitty/theme';
import { store } from './store';
import { applyThemeCssVars, initialSelection, webThemeStorage } from '../theme';
import type { RootState } from './store';
import { AppShell } from '../components/Shell';
import { ProtectedRoute, PublicRoute, LandingRedirect } from '../routes/ProtectedRoute';
import { Login } from '../pages/Login';
import { Signup } from '../pages/Signup';
import { Home } from '../pages/Home';
import { Overview } from '../pages/Overview';
import { Groups } from '../pages/Groups';
import { GroupDetail } from '../pages/GroupDetail';
import { PersonDay } from '../pages/PersonDay';
import { Circle } from '../pages/Circle';
import { TaskList } from '../pages/TaskList';
import { CreateTask } from '../pages/CreateTask';
import { TaskDetail } from '../pages/TaskDetail';
import { Lists } from '../pages/Lists';
import { ListDetail } from '../pages/ListDetail';
import { WeekOverview } from '../pages/WeekOverview';
import { Calendar } from '../pages/Calendar';
import { Archive } from '../pages/Archive';
import { EventDetail } from '../pages/EventDetail';
import { EventForm } from '../pages/EventForm';
import { ListTemplates } from '../pages/ListTemplates';
import { TemplateBank } from '../pages/TemplateBank/TemplateBank';
import { Settings } from '../pages/Settings';
import { ThemeLab } from '../pages/ThemeLab';
import { UnauthorizedModal } from '../components/UnauthorizedModal';
import { hideUnauthorizedModal } from '../features/auth/authSlice';
import { WorkoutListView } from '../components/WorkoutListView';
import { WorkoutBuilder } from '../components/WorkoutBuilder';
import { WorkoutDayDetail } from '../components/WorkoutDayDetail';
import { ActiveWorkout } from '../components/ActiveWorkout';
import { WorkoutHistory } from '../components/WorkoutHistory';
import { WorkoutSession } from '../pages/WorkoutSession/WorkoutSession';
import { CoachingRoute } from '../routes/CoachingRoute';
import { AdminRoute } from '../routes/AdminRoute';
import { AdminUsers, AdminUserDetail, AdminTickets } from '../pages/Admin';
import { CoachSignup } from '../pages/CoachSignup';
import { DialogHost } from '../components/ui';
import { NoteFormProvider } from '../components/notes';
import '../theme/fonts.css';
import '../index.css';

function AppContent() {
  const dispatch = useDispatch();
  const showUnauthorizedModal = useSelector((state: RootState) => state.auth.showUnauthorizedModal);

  const handleCloseModal = () => {
    dispatch(hideUnauthorizedModal());
  };

  return (
    <BrowserRouter>
      <NoteFormProvider>
        <Routes>
          <Route path="/" element={<AppShell />}>
            {/* Public routes */}
            <Route element={<PublicRoute />}>
              <Route path="login" element={<Login />} />
              <Route path="signup" element={<Signup />} />
            </Route>

            {/* Coach signup: open to visitors and to signed-in users upgrading their account */}
            <Route path="coach/signup" element={<CoachSignup />} />

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route path="overview" element={<Overview />} />
              <Route path="home" element={<Home />} />
              <Route path="tasks" element={<TaskList />} />
              <Route path="tasks/new" element={<CreateTask />} />
              <Route path="tasks/:id" element={<TaskDetail />} />
              <Route path="lists" element={<Lists />} />
              <Route path="lists/:id" element={<ListDetail />} />
              <Route path="week" element={<WeekOverview />} />
              <Route path="groups" element={<Groups />} />
              <Route path="groups/:id" element={<GroupDetail />} />
              <Route path="circle" element={<Circle />} />
              <Route path="circle/:userId" element={<PersonDay />} />
              <Route path="calendar" element={<Calendar />} />
              <Route path="archive" element={<Archive />} />
              <Route path="events/new" element={<EventForm />} />
              <Route path="events/:id" element={<EventDetail />} />
              <Route path="events/:id/edit" element={<EventForm />} />
              <Route path="list-templates" element={<ListTemplates />} />
              <Route path="list-templates/:type" element={<ListTemplates />} />
              <Route path="template-bank" element={<TemplateBank />} />
              <Route path="settings" element={<Settings />} />
              <Route path="theme-lab" element={<ThemeLab />} />

              {/* Workout routes */}
              <Route path="workouts" element={<WorkoutListView />} />
              <Route path="workouts/new" element={<WorkoutBuilder />} />
              <Route path="workouts/day/:workoutDayId" element={<WorkoutDayDetail />} />
              <Route path="workouts/active/:sessionId" element={<ActiveWorkout />} />
              <Route path="workouts/history" element={<WorkoutHistory />} />
              <Route path="workouts/session/:sessionId" element={<WorkoutSession />} />

              {/* Trainer portal */}
              <Route path="exercises" element={<CoachingRoute page="ExerciseBank" />} />
              <Route path="programmes" element={<CoachingRoute page="Programmes" />} />
              <Route path="programmes/new" element={<CoachingRoute page="ProgrammeBuilder" />} />
              <Route path="programmes/import" element={<CoachingRoute page="ProgrammeImport" />} />
              <Route path="programmes/:listId" element={<CoachingRoute page="ProgrammeBuilder" />} />
              <Route path="clients" element={<CoachingRoute page="Clients" />} />
              <Route path="clients/:clientId" element={<CoachingRoute page="ClientDetail" />} />
              <Route path="clients/:clientId/sessions/:sessionId" element={<CoachingRoute page="ClientSession" />} />

              {/* Back-office admin (docs/features/admin-panel.md) */}
              <Route element={<AdminRoute />}>
                <Route path="admin" element={<AdminUsers />} />
                <Route path="admin/users/:userId" element={<AdminUserDetail />} />
                <Route path="admin/tickets" element={<AdminTickets />} />
              </Route>
            </Route>

            {/* Root and unknown paths → the user's landing page (coaches: /clients) */}
            <Route index element={<LandingRedirect />} />
            <Route path="*" element={<LandingRedirect />} />
          </Route>
        </Routes>

        {/* Global Unauthorized Modal */}
        <UnauthorizedModal isOpen={showUnauthorizedModal} onClose={handleCloseModal} />
        <DialogHost />
      </NoteFormProvider>
    </BrowserRouter>
  );
}

const startingTheme = initialSelection();

function App() {
  return (
    <Provider store={store}>
      <ThemeController
        storage={webThemeStorage}
        initial={startingTheme}
        onThemeChange={applyThemeCssVars}
      >
        <AppContent />
      </ThemeController>
    </Provider>
  );
}

export default App;
