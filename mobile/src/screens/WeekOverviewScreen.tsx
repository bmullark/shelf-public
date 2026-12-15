import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, ScreenHeader } from '@indy-kitty/ui-primitives';
import { useGetTodayPlanQuery, useGetWeeklyPlanByDateQuery, type Task } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { WeeklyPlanWizard } from '../components/weekly-plan/WeeklyPlanWizard';
import { localWeekStart } from '../components/weekly-plan/days';
import { WeekScheduleOverview } from '../components/events/WeekScheduleOverview';
import { EventPrepSection } from '../components/events/EventPrepSection';
import { WeeklyTargets } from '../components/week-overview/WeeklyTargets';
import { WeekCommitments } from '../components/week-overview/WeekCommitments';
import { WeekOverviewSection } from '../components/week-overview/WeekOverviewSection';
import { computeWeekStart } from '../utils/week';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const rangeLabel = (monday: Date): string => {
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${fmt(monday)} – ${fmt(sunday)}`;
};

/** "Your week": targets, fixed slots and commitments at a glance; Edit plan opens the wizard. */
export const WeekOverviewScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<Nav>();
  const [editing, setEditing] = useState(false);

  const weekStartDate = useMemo(() => computeWeekStart(new Date()), []);
  const monday = useMemo(() => localWeekStart(weekStartDate), [weekStartDate]);
  const today = useMemo(() => new Date(), []);
  const { data, refetch } = useGetWeeklyPlanByDateQuery({ date: weekStartDate });
  const { data: todayPlan } = useGetTodayPlanQuery();
  const plan = data?.plan;
  const todayKey = today.toISOString().split('T')[0];
  const onTodayIds = useMemo(
    () => new Set((todayPlan?.plan?.items ?? []).map((i) => (typeof i.task === 'string' ? i.task : (i.task as Task)._id))),
    [todayPlan]
  );
  const openEvent = (eventId: string) => navigation.navigate('EventDetail', { eventId });

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader title="Your week" subtitle={rangeLabel(monday)} onBack={() => navigation.goBack()} topInset={insets.top} />

      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + theme.spacing.xl }}>
        <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg }}>
          <Button onPress={() => setEditing(true)} fullWidth>
            {plan?.userConfirmed ? 'Edit plan' : 'Plan your week'}
          </Button>
        </View>

        <WeekOverviewSection title="Weekly targets">
          <WeeklyTargets />
        </WeekOverviewSection>

        <WeekOverviewSection title="Schedule">
          <WeekScheduleOverview weekStart={monday} onOpenEvent={openEvent} />
        </WeekOverviewSection>

        <WeekOverviewSection title="Committed this week">
          <WeekCommitments items={plan?.items ?? []} />
        </WeekOverviewSection>

        <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xl }}>
          <EventPrepSection anchor={today} planDate={todayKey} addedTaskIds={onTodayIds} />
        </View>
      </ScrollView>

      <WeeklyPlanWizard
        visible={editing}
        onClose={() => {
          setEditing(false);
          refetch();
        }}
        weekStartDate={weekStartDate}
      />
    </View>
  );
};
