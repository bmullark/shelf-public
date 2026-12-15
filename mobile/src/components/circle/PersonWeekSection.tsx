import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { SectionHeader } from '@indy-kitty/ui-primitives';
import { intentionLabel, type CircleWeekView } from '@indy-kitty/shared';
import { CircleProgressBar } from './CircleProgressBar';

/** Their weekly intentions as bars ("Gym · 2 of 3"). Labels stay private at progress detail. */
export const PersonWeekSection: React.FC<{ week: CircleWeekView }> = ({ week }) => {
  const theme = useTheme();
  if (!week.intentions.length) return null;
  return (
    <View style={{ marginTop: theme.spacing.lg }}>
      <SectionHeader title="This week" />
      {week.intentions.map((intention, i) => (
        <View key={intention._id} style={{ paddingVertical: theme.spacing.sm, gap: theme.spacing.xs }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
            {intentionLabel(intention, i)}
            {intention.met ? ' ✓' : ''}
          </Text>
          <CircleProgressBar ratio={intention.target ? intention.done / intention.target : 0} complete={intention.met} />
        </View>
      ))}
    </View>
  );
};
