import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import type { Task, WeeklyPlanItem } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { WeekScheduleOverview } from '../../events/WeekScheduleOverview';
import { WeeklyEventPrep } from '../../events/WeeklyEventPrep';
import { localWeekStart } from '../days';

interface ScheduleStepProps {
  /** Monday, YYYY-MM-DD. */
  weekStartDate: string;
  items: WeeklyPlanItem[];
  onLeave: () => void;
}

/** Weekly wizard step: the week's recurring events (cancel / move this week's
 *  occurrence) plus prompts to commit prep for events with linked tasks. */
export const ScheduleStep: React.FC<ScheduleStepProps> = ({ weekStartDate, items, onLeave }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const weekStart = useMemo(() => localWeekStart(weekStartDate), [weekStartDate]);
  const committedTaskIds = useMemo(
    () => new Set(items.map((i) => (typeof i.task === 'string' ? i.task : (i.task as Task)._id))),
    [items]
  );

  return (
    <View style={{ gap: theme.spacing.xl }}>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
        Your fixed slots this week. Not happening this time? Tap one to cancel or move just this week.
      </Text>
      <WeekScheduleOverview
        weekStart={weekStart}
        onOpenEvent={(eventId) => {
          onLeave();
          navigation.navigate('EventDetail', { eventId });
        }}
      />
      <WeeklyEventPrep weekStart={weekStart} weekStartDate={weekStartDate} committedTaskIds={committedTaskIds} />
    </View>
  );
};
