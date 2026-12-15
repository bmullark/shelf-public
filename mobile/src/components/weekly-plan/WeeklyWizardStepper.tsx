import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface WeeklyWizardStepperProps {
  /** Short labels for each step, in order. */
  labels: string[];
  activeIndex: number;
  onSelect?: (index: number) => void;
}

/** Progress dots + current step label for the weekly wizard. */
export const WeeklyWizardStepper: React.FC<WeeklyWizardStepperProps> = ({ labels, activeIndex }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
        {labels.map((label, i) => (
          <View
            key={label}
            style={{
              flex: 1,
              height: 4,
              borderRadius: theme.borderRadius.full,
              backgroundColor: i <= activeIndex ? theme.roles.accent : theme.colors.neutral[200],
            }}
          />
        ))}
      </View>
      <Text
        style={{
          fontSize: theme.typography.fontSize.xs,
          fontFamily: theme.typography.fontFamily.medium,
          color: theme.roles.textMuted,
        }}
      >
        Step {activeIndex + 1} of {labels.length} · {labels[activeIndex]}
      </Text>
    </View>
  );
};
