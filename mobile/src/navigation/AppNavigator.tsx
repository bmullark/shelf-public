import React, { useEffect } from 'react';
import { NavigationContainer, createNavigationContainerRef, type NavigatorScreenParams, type LinkingOptions } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Notifications from 'expo-notifications';
import { useAppSelector } from '../store/hooks';
import { WorkoutOfflineSync } from '../components/workout/WorkoutOfflineSync';
import { TabNavigator, type TabParamList } from './TabNavigator';
import { DEV_PREFIXES, devScreenPaths } from './devLinking';
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { CreateTaskScreen } from '../screens/CreateTaskScreen';
import { WorkoutListScreen } from '../screens/WorkoutListScreen';
import { WorkoutPhaseScreen } from '../screens/WorkoutPhaseScreen';
import { WorkoutDayScreen } from '../screens/WorkoutDayScreen';
import { ProgrammeEditScreen } from '../screens/ProgrammeEditScreen';
import { ActiveWorkoutScreen } from '../screens/ActiveWorkoutScreen';
import { ActivePracticeScreen } from '../screens/ActivePracticeScreen';
import { RoundTimerScreen } from '../screens/RoundTimerScreen';
import { WorkoutHistoryScreen } from '../screens/WorkoutHistoryScreen';
import { CreateListWizardScreen } from '../screens/CreateListWizardScreen';
import { CreateGroupScreen } from '../screens/CreateGroupScreen';
import { ListDetailScreen } from '../screens/ListDetailScreen';
import { GroupDetailScreen } from '../screens/GroupDetailScreen';
import { TaskDetailScreen } from '../screens/TaskDetailScreen';
import { TaskListScreen } from '../screens/TaskListScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { TemplateBankScreen } from '../screens/TemplateBankScreen';
import { HouseholdWizardScreen } from '../screens/HouseholdWizardScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { ContactsScreen } from '../screens/ContactsScreen';
import { ContactSyncScreen } from '../screens/ContactSyncScreen';
import { InviteAcceptScreen } from '../screens/InviteAcceptScreen';
import { WorkoutBuilderScreen } from '../screens/WorkoutBuilderScreen';
import { ExerciseHistoryScreen } from '../screens/ExerciseHistoryScreen';
import { WorkoutSessionDetailScreen } from '../screens/WorkoutSessionDetailScreen';
import { PeopleScreen } from '../screens/PeopleScreen';
import { WeekOverviewScreen } from '../screens/WeekOverviewScreen';
import { BugReportScreen } from '../screens/BugReportScreen';
import { EventDetailScreen } from '../screens/EventDetailScreen';
import { EventFormScreen } from '../screens/EventFormScreen';
import { ArchiveScreen } from '../screens/ArchiveScreen';
import { CircleScreen } from '../screens/CircleScreen';
import { PersonDayScreen } from '../screens/PersonDayScreen';
import { WelcomeWizardScreen } from '../screens/WelcomeWizardScreen';
import { needsOnboarding } from '../utils/onboarding';
import type { ListType, OccurrenceRef, RecurrenceType } from '@indy-kitty/shared';
import { weekStartForReminder } from '../utils/week';
import { TIMER_NOTIFICATION_TYPE } from '../utils/timerNotifications';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Login: undefined;
  Signup: { inviteToken?: string } | undefined;
  InviteAccept: { token: string };
  CreateTask:
    | {
        newWorkoutListId?: string;
        prefillTitle?: string;
        taskId?: string;
        /** Pre-select the list (e.g. adding a build-up task from an event). */
        listId?: string;
        recurrence?: RecurrenceType;
        /** From Quick add's "More": a Focus task's type and minutes, and open on the second page. */
        typeId?: string;
        focusMinutes?: number;
        startStep?: 'details';
      }
    | undefined;
  WorkoutList: undefined;
  WorkoutPhase: { phaseId: string };
  ProgrammeEdit: { phaseId: string };
  WorkoutDay: { workoutDayId: string };
  ActiveWorkout: { sessionId: string };
  ActivePractice: { taskId: string };
  RoundTimer: undefined;
  WorkoutHistory: undefined;
  CreateListWizard: { listId?: string; initialType?: ListType; groupId?: string };
  CreateGroup: undefined;
  ListDetail: { listId: string };
  GroupDetail: { groupId: string };
  TaskDetail: { taskId: string };
  TaskList: undefined;
  Settings: undefined;
  NotificationSettings: undefined;
  TemplateBank: undefined;
  HouseholdWizard: undefined;
  Notifications: undefined;
  Contacts: undefined;
  ContactSync: undefined;
  WorkoutBuilder: { taskId?: string; listId?: string; workoutDayId?: string; programmeListId?: string };
  ExerciseHistory: { exerciseId: string; exerciseName?: string };
  WorkoutSessionDetail: { sessionId: string };
  People: undefined;
  WeekOverview: undefined;
  /** `from`: the screen the report is about, attached to the ticket. */
  BugReport: { from?: string } | undefined;
  EventDetail: { eventId: string; occurrence?: OccurrenceRef };
  /**
   * New or edit event. New events are one-off (a dated event list) unless `recurring`;
   * `date` ('YYYY-MM-DD') pre-fills the day, `listId` makes it inside that list; `title` and
   * `description` come from the list wizard's first page (`fromWizard`: Back returns there, and
   * saving replaces both screens with the new event).
   */
  EventForm:
    | { eventId?: string; listId?: string; occurrence?: OccurrenceRef; date?: string; recurring?: boolean; title?: string; description?: string; fromWizard?: boolean }
    | undefined;
  Archive: undefined;
  Circle: undefined;
  /** Someone's shared day, read-only. `date` is the plan date (YYYY-MM-DD). */
  PersonDay: { userId: string; date: string };
  Welcome: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const navigationRef = createNavigationContainerRef<RootStackParamList>();

// Deep links: shelf://invite/<token> → InviteAccept. Registered in both the
// authenticated and unauthenticated stacks so the link resolves in either state.
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['shelf://', ...(__DEV__ ? DEV_PREFIXES : [])],
  config: {
    screens: {
      ...(__DEV__ ? devScreenPaths() : {}),
      InviteAccept: 'invite/:token',
    },
  },
};

// Morning reminder ("plan today") → today's date.
// Evening reminder ("plan tomorrow") → tomorrow's date.
// Match HomeScreen.formatDateForAPI: ISO UTC YYYY-MM-DD.
const computePlanDate = (reminderTime?: string): string => {
  const d = new Date();
  if (reminderTime === 'evening') d.setDate(d.getDate() + 1);
  return d.toISOString().split('T')[0];
};

export const AppNavigator: React.FC = () => {
  const isAuthenticated = useAppSelector((state) => state.auth?.isAuthenticated ?? false);
  const showWelcome = useAppSelector((state) => needsOnboarding(state.auth?.user));

  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (!navigationRef.isReady() || !isAuthenticated) return;

      const data = response.notification.request.content.data as {
        type?: string;
        taskId?: string;
        listId?: string;
        groupId?: string;
        token?: string;
        reminderTime?: 'morning' | 'evening' | 'sunday_evening' | 'monday_morning';
        targetDate?: string;
        targetWeekStartDate?: string;
      };

      if (data.type === 'daily_plan_reminder' || data.type === 'plan_reminder') {
        const planDate = data.targetDate || computePlanDate(data.reminderTime);
        navigationRef.navigate('Tabs', {
          screen: 'TodayTab',
          params: { openPlanWizard: true, planDate },
        });
      } else if (
        data.type === 'weekly_plan_reminder' ||
        data.type === 'weekend_plan_reminder'
      ) {
        const weekStartDate =
          data.targetWeekStartDate || weekStartForReminder(data.type, data.reminderTime);
        navigationRef.navigate('Tabs', {
          screen: 'TodayTab',
          params: { openWeeklyWizard: true, weekStartDate },
        });
      } else if (
        (data.type === 'task_assigned' ||
          data.type === 'task_completed' ||
          data.type === 'task_status_changed') &&
        data.taskId
      ) {
        navigationRef.navigate('TaskDetail', { taskId: data.taskId });
      } else if (data.type === 'trainer_invitation' && data.token) {
        navigationRef.navigate('InviteAccept', { token: data.token });
      } else if (data.type === 'programme_assigned' && data.listId) {
        navigationRef.navigate('WorkoutPhase', { phaseId: data.listId });
      } else if (data.type === 'list_shared' || data.type === 'list_activity_digest') {
        if (data.listId) {
          navigationRef.navigate('ListDetail', { listId: data.listId });
        }
      } else if (data.type === TIMER_NOTIFICATION_TYPE) {
        // Timer alarm — just bring the app (and the running timer) forward.
      } else if (data.type === 'contact_invitation') {
        navigationRef.navigate('Contacts');
      } else if (data.type === 'circle_invitation' || data.type === 'circle_celebration' || data.type === 'circle_recap') {
        navigationRef.navigate('Circle');
      } else if (data.type === 'cheer_received' || data.type === 'plan_note_received' || data.type === 'nudge_received') {
        navigationRef.navigate('Tabs', { screen: 'TodayTab' });
      } else {
        navigationRef.navigate('Notifications');
      }
    });

    return () => sub.remove();
  }, [isAuthenticated]);

  return (
    <NavigationContainer ref={navigationRef} linking={linking}>
      {isAuthenticated && <WorkoutOfflineSync />}
      <Stack.Navigator
        id="root"
        screenOptions={{
          headerShown: false,
        }}
        initialRouteName={isAuthenticated && showWelcome ? 'Welcome' : undefined}
      >
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Tabs" component={TabNavigator} />
            <Stack.Screen name="Welcome" component={WelcomeWizardScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="CreateTask" component={CreateTaskScreen} />
            <Stack.Screen
              name="WorkoutList"
              component={WorkoutListScreen}
              options={{ title: 'Workouts', headerShown: false }}
            />
            <Stack.Screen
              name="WorkoutPhase"
              component={WorkoutPhaseScreen}
              options={{ title: 'Workout Phase', headerShown: false }}
            />
            <Stack.Screen
              name="ProgrammeEdit"
              component={ProgrammeEditScreen}
              options={{ title: 'Edit programme', headerShown: false }}
            />
            <Stack.Screen
              name="WorkoutDay"
              component={WorkoutDayScreen}
              options={{ title: 'Session', headerShown: false }}
            />
            <Stack.Screen
              name="ActiveWorkout"
              component={ActiveWorkoutScreen}
              options={{ title: 'Active Workout', headerShown: false }}
            />
            <Stack.Screen
              name="ActivePractice"
              component={ActivePracticeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="RoundTimer"
              component={RoundTimerScreen}
              options={{ headerShown: false, gestureEnabled: false }}
            />
            <Stack.Screen
              name="WorkoutHistory"
              component={WorkoutHistoryScreen}
              options={{ title: 'Workout History', headerShown: false }}
            />
            <Stack.Screen
              name="CreateListWizard"
              component={CreateListWizardScreen}
              options={{ title: 'Create List', headerShown: false }}
            />
            <Stack.Screen
              name="CreateGroup"
              component={CreateGroupScreen}
              options={{ title: 'Create Group', headerShown: false }}
            />
            <Stack.Screen
              name="ListDetail"
              component={ListDetailScreen}
              options={{ title: 'List', headerShown: false }}
            />
            <Stack.Screen
              name="GroupDetail"
              component={GroupDetailScreen}
              options={{ title: 'Group', headerShown: false }}
            />
            <Stack.Screen
              name="TaskDetail"
              component={TaskDetailScreen}
              options={{ title: 'Task', headerShown: false }}
            />
            <Stack.Screen
              name="TaskList"
              component={TaskListScreen}
              options={{ title: 'Tasks', headerShown: false }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{ title: 'Settings', headerShown: false }}
            />
            <Stack.Screen
              name="NotificationSettings"
              component={NotificationSettingsScreen}
              options={{ title: 'Notifications', headerShown: false }}
            />
            <Stack.Screen
              name="TemplateBank"
              component={TemplateBankScreen}
              options={{ title: 'Template Bank', headerShown: false }}
            />
            <Stack.Screen
              name="HouseholdWizard"
              component={HouseholdWizardScreen}
              options={{ title: 'Set up household', headerShown: false }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ title: 'Notifications', headerShown: false }}
            />
            <Stack.Screen
              name="Contacts"
              component={ContactsScreen}
              options={{ title: 'Contacts', headerShown: false }}
            />
            <Stack.Screen
              name="ContactSync"
              component={ContactSyncScreen}
              options={{ title: 'Find contacts', headerShown: false }}
            />
            <Stack.Screen
              name="InviteAccept"
              component={InviteAcceptScreen}
              options={{ title: 'Invitation', headerShown: false }}
            />
            <Stack.Screen
              name="WorkoutBuilder"
              component={WorkoutBuilderScreen}
              options={{ title: 'Workout Builder', headerShown: false }}
            />
            <Stack.Screen
              name="ExerciseHistory"
              component={ExerciseHistoryScreen}
              options={{ title: 'Exercise History', headerShown: false }}
            />
            <Stack.Screen name="WorkoutSessionDetail" component={WorkoutSessionDetailScreen} options={{ headerShown: false }} />
            <Stack.Screen name="People" component={PeopleScreen} options={{ title: 'People', headerShown: false }} />
            <Stack.Screen name="WeekOverview" component={WeekOverviewScreen} options={{ title: 'Your week', headerShown: false }} />
            <Stack.Screen name="BugReport" component={BugReportScreen} options={{ title: 'Report a bug', headerShown: false }} />
            <Stack.Screen
              name="EventDetail"
              component={EventDetailScreen}
              options={{ title: 'Event', headerShown: false }}
            />
            <Stack.Screen
              name="EventForm"
              component={EventFormScreen}
              options={{ title: 'Event', headerShown: false }}
            />
            <Stack.Screen name="Archive" component={ArchiveScreen} options={{ title: 'Archive', headerShown: false }} />
            <Stack.Screen name="Circle" component={CircleScreen} options={{ title: 'Circle', headerShown: false }} />
            <Stack.Screen name="PersonDay" component={PersonDayScreen} options={{ title: 'Their day', headerShown: false }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="InviteAccept" component={InviteAcceptScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
