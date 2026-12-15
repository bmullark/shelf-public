import type { PathConfigMap } from '@react-navigation/native';
import type { RootStackParamList } from './AppNavigator';

const ROOT_SCREENS: (keyof RootStackParamList)[] = [
  'Welcome', 'CreateTask', 'WorkoutList', 'WorkoutPhase', 'ProgrammeEdit', 'WorkoutDay', 'ActiveWorkout',
  'ActivePractice', 'RoundTimer', 'WorkoutHistory', 'CreateListWizard', 'CreateGroup', 'ListDetail',
  'GroupDetail', 'TaskDetail', 'TaskList', 'Settings', 'NotificationSettings', 'TemplateBank',
  'HouseholdWizard', 'Notifications', 'Contacts', 'ContactSync', 'WorkoutBuilder', 'ExerciseHistory',
  'WorkoutSessionDetail', 'People', 'WeekOverview', 'BugReport', 'EventDetail', 'EventForm', 'Archive',
  'Circle', 'PersonDay', 'Login', 'Signup',
];
const TABS = ['TodayTab', 'ListsTab', 'CalendarTab', 'MoreTab'];

/** The dev client's own scheme, which debug builds always register (`shelf://` needs a fresh prebuild). */
export const DEV_PREFIXES = ['exp+shelf://'];

/**
 * Debug builds only: `exp+shelf://dev/<ScreenName>?param=value` opens any screen, so
 * tools/ux-map can screenshot the app with `xcrun simctl openurl`.
 */
export function devScreenPaths(): PathConfigMap<RootStackParamList> {
  const paths: Record<string, unknown> = Object.fromEntries(ROOT_SCREENS.map((s) => [s, `dev/${s}`]));
  paths.Tabs = { screens: Object.fromEntries(TABS.map((t) => [t, `dev/${t}`])) };
  return paths as PathConfigMap<RootStackParamList>;
}
