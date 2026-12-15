import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetWeeklyPlanByDateQuery,
  useConfirmWeeklyPlanMutation,
  useGetTasksQuery,
  useGetListsQuery,
} from '@indy-kitty/shared';
import { CalendarRange, X } from 'lucide-react-native';
import { computeWeekStart, getDeadlinesInWeek } from '../../utils/week';
import { WeeklyWizardStepper } from './WeeklyWizardStepper';
import { WeeklyWizardNav } from './WeeklyWizardNav';
import { CapacityStep } from './steps/CapacityStep';
import { IntentionsStep } from './steps/IntentionsStep';
import { ScheduleStep } from './steps/ScheduleStep';
import { EventsStep } from './steps/EventsStep';
import { PlanAheadStep } from './steps/PlanAheadStep';
import { DayAssignmentStep } from './steps/DayAssignmentStep';
import { ReviewStep } from './steps/ReviewStep';

interface WeeklyPlanWizardProps {
  visible: boolean;
  onClose: () => void;
  /** Week start (Monday, YYYY-MM-DD). */
  weekStartDate: string;
}

const STEP_LABELS = ['Capacity', 'Priorities', 'Schedule', 'Coming up', 'Plan ahead', 'Days', 'Review'];

const formatWeekRange = (weekStart: string): string => {
  const start = new Date(`${weekStart}T00:00:00.000Z`);
  const end = new Date(start.getTime());
  end.setUTCDate(end.getUTCDate() + 6);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return `Week of ${fmt(start)} – ${fmt(end)}`;
};

export const WeeklyPlanWizard: React.FC<WeeklyPlanWizardProps> = ({ visible, onClose, weekStartDate }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { data: planData } = useGetWeeklyPlanByDateQuery({ date: weekStartDate });
  const { data: tasksData } = useGetTasksQuery();
  const { data: listsData } = useGetListsQuery();
  const [confirmWeeklyPlan] = useConfirmWeeklyPlanMutation();

  const [step, setStep] = useState(0);

  // Recurring events are scheduled on the Schedule step, not picked as tasks.
  const allTasks = useMemo(() => (tasksData?.tasks ?? []).filter((t) => !t.eventSchedule), [tasksData]);
  const allLists = useMemo(() => listsData?.lists ?? [], [listsData]);
  const plan = planData?.plan;
  const items = useMemo(() => plan?.items ?? [], [plan]);
  const intentions = useMemo(() => plan?.intentions ?? [], [plan]);
  const focusLists = useMemo(() => plan?.focusLists ?? [], [plan]);
  const capacity = useMemo(() => plan?.capacity ?? {}, [plan]);

  const deadlines = useMemo(
    () => getDeadlinesInWeek(allLists, allTasks, weekStartDate),
    [allLists, allTasks, weekStartDate]
  );

  const todayIndex = computeWeekStart(new Date()) === weekStartDate ? new Date().getUTCDay() : null;

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible, weekStartDate]);

  const isLast = step === STEP_LABELS.length - 1;

  const handleFinish = async () => {
    try {
      await confirmWeeklyPlan().unwrap();
    } catch {
      // non-fatal — plan still closes
    }
    onClose();
  };

  const handleNext = () => {
    if (isLast) handleFinish();
    else setStep((s) => Math.min(s + 1, STEP_LABELS.length - 1));
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
        {/* Header */}
        <View
          style={{
            padding: theme.spacing.lg,
            paddingTop: insets.top + theme.spacing.lg,
            borderBottomWidth: theme.shape.borderWidth,
            borderBottomColor: theme.colors.neutral[200],
            gap: theme.spacing.md,
          }}
        >
          <Pressable onPress={onClose} style={{ alignSelf: 'flex-end' }}>
            <X size={24} color={theme.roles.textMuted} />
          </Pressable>
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              <CalendarRange size={24} color={theme.roles.accentText} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xl,
                  fontFamily: theme.typography.fontFamily.bold,
                  color: theme.roles.text,
                }}
              >
                Plan Your Week
              </Text>
            </View>
            <Text style={{ marginTop: theme.spacing.xs, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              {formatWeekRange(weekStartDate)}
            </Text>
          </View>
          <WeeklyWizardStepper labels={STEP_LABELS} activeIndex={step} />
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }} keyboardShouldPersistTaps="handled">
          {step === 0 && <CapacityStep capacity={capacity} date={weekStartDate} />}
          {step === 1 && <IntentionsStep intentions={intentions} allLists={allLists} date={weekStartDate} />}
          {step === 2 && <ScheduleStep weekStartDate={weekStartDate} items={items} onLeave={onClose} />}
          {step === 3 && <EventsStep deadlines={deadlines} />}
          {step === 4 && (
            <PlanAheadStep weekStartDate={weekStartDate} focusLists={focusLists} items={items} />
          )}
          {step === 5 && (
            <DayAssignmentStep
              weekStartDate={weekStartDate}
              items={items}
              intentions={intentions}
              allTasks={allTasks}
              allLists={allLists}
              todayIndex={todayIndex}
            />
          )}
          {step === 6 && <ReviewStep intentions={intentions} items={items} focusLists={focusLists} />}
        </ScrollView>

        <WeeklyWizardNav
          isFirst={step === 0}
          isLast={isLast}
          onBack={() => setStep((s) => Math.max(s - 1, 0))}
          onNext={handleNext}
          onCancel={onClose}
        />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
