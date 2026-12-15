import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CalendarClock } from 'lucide-react-native';
import { isActiveOccurrence } from '@indy-kitty/shared';
import { DayScheduleList } from './DayScheduleList';
import { useOccurrences } from './useOccurrences';

interface DayScheduleSectionProps {
  date: Date;
  title?: string;
}

/** Titled block of the day's time-slotted events (used by the plan-your-day wizard). */
export const DayScheduleSection: React.FC<DayScheduleSectionProps> = ({ date, title = 'Schedule' }) => {
  const theme = useTheme();
  const { occurrences } = useOccurrences(date, 1);
  const count = occurrences.filter(isActiveOccurrence).length;
  if (count === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
        <CalendarClock size={18} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {title} ({count})
        </Text>
      </View>
      <DayScheduleList date={date} />
    </View>
  );
};
