import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { circleProgressLabel, type CheerEmoji, type PersonDayResponse } from '@indy-kitty/shared';
import { CircleAvatar } from './CircleAvatar';
import { CheerPicker } from './CheerPicker';

interface PersonDaySummaryProps {
  day: PersonDayResponse;
  myDayCheer?: CheerEmoji;
  onCheerDay: (emoji: CheerEmoji) => void;
}

/** Their ring and "3 of 5 done", with cheers for the day as a whole. */
export const PersonDaySummary: React.FC<PersonDaySummaryProps> = ({ day, myDayCheer, onCheerDay }) => {
  const theme = useTheme();
  const { progress } = day;
  const inProgress = progress.inProgress ? ` · ${progress.inProgress} in progress` : '';

  return (
    <View style={{ alignItems: 'center', gap: theme.spacing.sm, paddingVertical: theme.spacing.lg }}>
      <CircleAvatar person={day.person} progress={progress} />
      <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        {circleProgressLabel(progress)}
        {inProgress}
      </Text>
      {day.detail === 'progress' && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
          {day.person.name} shares their progress, not the items.
        </Text>
      )}
      <CheerPicker label="Cheer the day" selected={myDayCheer} onCheer={onCheerDay} />
    </View>
  );
};
