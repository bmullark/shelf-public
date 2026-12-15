import React, { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, ScrollView, StyleSheet, Animated } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { useAppSelector } from '../store/hooks';
import {
  useGetPlanByDateQuery,
  useGetHomeDataQuery,
  useGetTypesQuery,
  useGetListsQuery,
  useGetUnreadNotificationCountQuery,
  useAddTaskToPlanMutation,
  useConfirmPlanMutation,
  useGetThisWeekPlanQuery,
  type Task,
} from '@indy-kitty/shared';
import { useNavigation, useRoute } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { RootStackParamList } from '../navigation/AppNavigator';
import type { TabParamList } from '../navigation/TabNavigator';
import { DailyPlanWizard } from '../components/DailyPlanWizard';
import { PlannedFromWeekSection } from '../components/PlannedFromWeekSection';
import { AddToShelfSheet } from '../components/AddToShelfSheet';
import { HomeHeader } from '../components/home/HomeHeader';
import { PinnedListsSection, type PinnedList } from '../components/home/PinnedListsSection';
import { TodayPlanSection } from '../components/home/TodayPlanSection';
import { PlanPrompt } from '../components/home/PlanPrompt';
import { PlanItemsList } from '../components/home/PlanItemsList';
import { DayScheduleList } from '../components/events/DayScheduleList';
import { HomeFabMenu } from '../components/home/HomeFabMenu';
import { useNoteForm } from '../components/notes';
import { AddItemToListModal } from '../components/home/AddItemToListModal';
import { ShelfItemActionSheet } from '../components/home/ShelfItemActionSheet';
import { PlanYourWeekCard } from '../components/home/PlanYourWeekCard';
import { TrainingCard } from '../components/home/TrainingCard';
import { idOf } from '../utils/trainingProgramme';
import { CoachInviteBanner } from '../components/home/CoachInviteBanner';
import { WelcomeHero } from '../components/home/WelcomeHero';
import { CircleTodaySection } from '../components/circle/CircleTodaySection';
import { isFirstRun } from '../utils/firstRun';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useShelfItemActions } from '../hooks/useShelfItemActions';
import { useClearCompletedTasks } from '../hooks/useClearCompletedTasks';
import { useDayNavigation } from '../hooks/useDayNavigation';
import { useShelfCompletion } from '../hooks/useShelfCompletion';
import { useOpenTask } from '../hooks/useOpenTask';
import { usePinnedListActions } from '../hooks/usePinnedListActions';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const formatDateForAPI = (date: Date): string => date.toISOString().split('T')[0];

export const HomeScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const tabNavigation = useNavigation<BottomTabNavigationProp<TabParamList, 'TodayTab'>>();
  const { openCapture } = useNoteForm();
  const route = useRoute<RouteProp<TabParamList, 'TodayTab'>>();
  const user = useAppSelector((state) => state.auth?.user);

  const day = useDayNavigation();
  const { currentDate, isToday } = day;
  const planDate = formatDateForAPI(currentDate);

  const { data: todayPlan, isLoading: planLoading, refetch: refetchPlan } = useGetPlanByDateQuery(planDate);
  const { data: homeData, isLoading: homeLoading, refetch: refetchHome } = useGetHomeDataQuery();
  const { data: typesData } = useGetTypesQuery();
  const { data: listsData } = useGetListsQuery();
  const { data: notificationCountData } = useGetUnreadNotificationCountQuery();
  const [confirmPlan, { isLoading: isConfirming }] = useConfirmPlanMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const { data: thisWeekPlanData } = useGetThisWeekPlanQuery();

  const types = typesData?.types || [];
  const lists = listsData?.lists || [];
  const weekPlanned = Boolean(thisWeekPlanData?.plan?.userConfirmed);

  const [showPlanWizard, setShowPlanWizard] = useState(false);
  const [showAddToShelf, setShowAddToShelf] = useState(false);
  const [actionTask, setActionTask] = useState<Task | null>(null);
  const [listToClear, setListToClear] = useState<PinnedList | null>(null);

  const { completedTasks, completingTasks, handleStatusChange } = useShelfCompletion(todayPlan?.plan?.items, planDate);
  const { clearFromDay, pushToTomorrow, toggleHiddenFromCircle } = useShelfItemActions(planDate, refetchPlan);
  const { clearCompleted, clearingListId, clearError, dismissClearError } = useClearCompletedTasks(refetchHome);
  const pinned = usePinnedListActions(refetchHome);
  const openTask = useOpenTask(types, lists);

  // Deep-link from a daily_plan_reminder push: jump to the target date and open the wizard.
  useEffect(() => {
    if (!route.params?.openPlanWizard) return;
    if (route.params.planDate) day.setCurrentDate(new Date(route.params.planDate));
    setShowPlanWizard(true);
    tabNavigation.setParams({ openPlanWizard: undefined, planDate: undefined });
  }, [route.params?.openPlanWizard, route.params?.planDate, tabNavigation]); // eslint-disable-line react-hooks/exhaustive-deps

  // Deep-link from a weekly/weekend plan reminder push: open Your week.
  useEffect(() => {
    if (!route.params?.openWeeklyWizard) return;
    navigation.navigate('WeekOverview');
    tabNavigation.setParams({ openWeeklyWizard: undefined, weekStartDate: undefined });
  }, [route.params?.openWeeklyWizard, navigation, tabNavigation]);

  const items = todayPlan?.plan?.items || [];
  const plannedItems = items.filter((i) => i.status === 'planned' || i.status === 'in_progress' || i.status === 'completed');
  // The week's picks are a starting point; once the day is planned they're on it (or dropped).
  const planSaved = Boolean(todayPlan?.plan?.userConfirmed) || plannedItems.length > 0;
  const totalIncompleteCount = plannedItems.filter((i) => i.status !== 'completed').length;
  const firstRun = isToday && !planLoading && Boolean(listsData) && isFirstRun(lists, plannedItems.length);
  const plannedTaskIds = new Set(
    plannedItems.map((i) => (typeof i.task === 'string' ? i.task : (i.task as Task)._id))
  );
  const plannedListIds = new Set(
    plannedItems.map((i) => (typeof i.task === 'string' ? null : idOf((i.task as Task).list))).filter((id): id is string => Boolean(id))
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg, paddingTop: insets.top + theme.spacing.lg }]}>
      <HomeHeader
        dateLabel={day.dateLabel}
        isToday={isToday}
        unreadCount={notificationCountData?.count || 0}
        onPrevDay={day.goToPreviousDay}
        onNextDay={day.goToNextDay}
        onToday={day.goToToday}
        onOpenNotifications={() => navigation.navigate('Notifications')}
      />

      <Animated.View
        style={[
          { flex: 1 },
          { transform: [{ translateX: day.swipeX.interpolate({ inputRange: [-300, 0, 300], outputRange: [-16, 0, 16], extrapolate: 'clamp' }) }] },
        ]}
        {...day.panHandlers}
      >
        <ScrollView style={styles.scrollView}>
          {isToday && <CircleTodaySection date={planDate} />}
          {isToday && <CoachInviteBanner />}
          {isToday && <TrainingCard plannedListIds={plannedListIds} />}

          {firstRun && <WelcomeHero onPlanDay={() => setShowPlanWizard(true)} />}

          {isToday && !weekPlanned && !firstRun && <PlanYourWeekCard onPress={() => navigation.navigate('WeekOverview')} />}

          {!firstRun && (
            <TodayPlanSection isToday={isToday} isLoading={planLoading || homeLoading} incompleteCount={totalIncompleteCount}>
              <DayScheduleList date={currentDate} />
              {!planSaved && (
                <PlannedFromWeekSection
                  date={planDate}
                  addedTaskIds={plannedTaskIds}
                  hideAdded
                  onAdd={(taskId) => addTaskToPlan({ taskId, date: planDate })}
                />
              )}
              <PlanPrompt
                isToday={isToday}
                emptyDateLabel={day.dateLabel}
                hasItems={plannedItems.length > 0}
                userConfirmed={Boolean(todayPlan?.plan?.userConfirmed)}
                isConfirming={isConfirming}
                onPlanDay={() => setShowPlanWizard(true)}
                onConfirmPlan={async () => {
                  try {
                    await confirmPlan(undefined).unwrap();
                  } catch (err) {
                    console.error('Failed to confirm plan:', err);
                  }
                }}
              />
              <PlanItemsList
                date={planDate}
                items={plannedItems}
                lists={lists}
                currentUserId={user?._id}
                completedTasks={completedTasks}
                completingTasks={completingTasks}
                onStatusChange={handleStatusChange}
                onTaskPress={openTask}
                onTaskLongPress={setActionTask}
              />
            </TodayPlanSection>
          )}

          <PinnedListsSection
            pinnedLists={homeData?.pinnedLists || []}
            updatingListTasks={pinned.updatingListTasks}
            onToggleTask={pinned.toggleTask}
            onOpenAddItem={pinned.openAddItem}
            onOpenTaskDetail={(taskId) => navigation.navigate('TaskDetail', { taskId })}
            onClearCompleted={setListToClear}
            clearingListId={clearingListId}
          />
        </ScrollView>
      </Animated.View>

      <HomeFabMenu
        onSelectExisting={() => setShowAddToShelf(true)}
        onAdd={() =>
          openCapture({
            planDate,
            onMoreTaskOptions: ({ title, ...draft }) => navigation.navigate('CreateTask', { prefillTitle: title, ...draft, startStep: 'details' }),
          })
        }
        onCreateList={() => navigation.navigate('CreateListWizard', {})}
      />

      <ShelfItemActionSheet
        visible={actionTask !== null}
        title={actionTask?.title}
        clearLabel={isToday ? 'Clear from today' : 'Clear from this day'}
        onClose={() => setActionTask(null)}
        onPushToTomorrow={() => {
          const id = actionTask?._id;
          setActionTask(null);
          if (id) pushToTomorrow(id);
        }}
        onClearFromDay={() => {
          const id = actionTask?._id;
          setActionTask(null);
          if (id) clearFromDay(id);
        }}
        hiddenFromCircle={actionTask?.hiddenFromCircle}
        onToggleCircle={() => {
          const task = actionTask;
          setActionTask(null);
          if (task) toggleHiddenFromCircle(task);
        }}
      />

      <ConfirmDialog
        visible={listToClear !== null}
        title="Clear completed items?"
        message={`Removes ${listToClear?.tasks.filter((t) => t.state === 'done').length ?? 0} completed items from "${listToClear?.name}". Completion history is kept.`}
        confirmLabel="Clear"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setListToClear(null)}
        onConfirm={() => {
          const list = listToClear;
          setListToClear(null);
          if (list) clearCompleted(list._id, list.tasks);
        }}
      />

      <ConfirmDialog visible={clearError !== null} title="Couldn't clear items" message={clearError ?? undefined} onConfirm={dismissClearError} />

      <DailyPlanWizard
        visible={showPlanWizard}
        onClose={() => {
          setShowPlanWizard(false);
          refetchPlan();
        }}
        date={planDate}
        existingTasks={plannedItems
          .map((item) => (typeof item.task === 'string' ? null : (item.task as Task)))
          .filter((t): t is Task => t !== null)}
      />


      <AddToShelfSheet
        visible={showAddToShelf}
        onClose={() => {
          setShowAddToShelf(false);
          refetchPlan();
        }}
        date={planDate}
      />

      <AddItemToListModal
        visible={pinned.addTarget !== null}
        list={pinned.addTarget}
        title={pinned.newItemTitle}
        isSubmitting={pinned.isCreatingTask}
        onChangeTitle={pinned.setNewItemTitle}
        onCancel={pinned.closeAddItem}
        onSubmit={pinned.submitAddItem}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollView: { flex: 1 },
});
