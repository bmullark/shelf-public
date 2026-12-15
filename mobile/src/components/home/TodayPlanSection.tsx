import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CheckSquare } from 'lucide-react-native';

interface TodayPlanSectionProps {
  isToday: boolean;
  isLoading: boolean;
  incompleteCount: number;
  children: React.ReactNode;
}

/** "Today's plan": the one list on Home. Rows (timed events, tasks, week
 *  commitments, prompts) are composed in by the screen. */
export const TodayPlanSection: React.FC<TodayPlanSectionProps> = ({ isToday, isLoading, incompleteCount, children }) => {
  const theme = useTheme();
  return (
    <View style={{ padding: theme.spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.lg }}>
        <CheckSquare size={24} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          {isToday ? "Today's plan" : 'Plan'} ({incompleteCount})
        </Text>
      </View>
      {isLoading ? <ActivityIndicator color={theme.roles.accentText} /> : <View style={{ gap: theme.spacing.md }}>{children}</View>}
    </View>
  );
};
