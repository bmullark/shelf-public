import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CalendarClock } from 'lucide-react-native';
import type { WeekDeadline } from '../../../utils/week';
import { WeeklyDeadlinesSection } from '../WeeklyDeadlinesSection';

interface EventsStepProps {
  deadlines: WeekDeadline[];
}

/** Step 3: review events & deadlines landing inside the week before planning days. */
export const EventsStep: React.FC<EventsStepProps> = ({ deadlines }) => {
  const theme = useTheme();

  return (
    <View>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.lg }}>
        Anything already fixed this week? Deadlines and dated lists show up here so you can plan around them.
      </Text>

      {deadlines.length > 0 ? (
        <WeeklyDeadlinesSection deadlines={deadlines} />
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.xl, gap: theme.spacing.sm }}>
          <CalendarClock size={32} color={theme.roles.textMuted} />
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
            Nothing fixed this week
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
              textAlign: 'center',
              paddingHorizontal: theme.spacing.lg,
            }}
          >
            Add a deadline to a list or task to have it surface here. A clear week, so plan freely.
          </Text>
        </View>
      )}
    </View>
  );
};
