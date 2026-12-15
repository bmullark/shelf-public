import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Card } from '@indy-kitty/ui-primitives';
import { PINNED_SECTION_TOP } from './PinnedListsSection';

interface PlanPromptProps {
  isToday: boolean;
  emptyDateLabel: string;
  hasItems: boolean;
  userConfirmed: boolean;
  isConfirming: boolean;
  onPlanDay: () => void;
  onConfirmPlan: () => void;
}

/** Plan Your Day (nothing planned), or confirm the plan (planned, not confirmed). */
export const PlanPrompt: React.FC<PlanPromptProps> = ({
  isToday,
  emptyDateLabel,
  hasItems,
  userConfirmed,
  isConfirming,
  onPlanDay,
  onConfirmPlan,
}) => {
  const theme = useTheme();
  const unconfirmed = isToday && hasItems && !userConfirmed;
  if (hasItems && !unconfirmed) return null;

  // Today, not planned yet: just the button, centred between the events and pinned lists.
  if (isToday && !hasItems) {
    return (
      // Above: the rows' gap + this padding. Below: Today's bottom padding + the pinned lists' top space.
      <View style={{ alignItems: 'center', paddingTop: theme.spacing.lg + PINNED_SECTION_TOP - theme.spacing.md }}>
        <Button onPress={onPlanDay}>Plan Your Day</Button>
      </View>
    );
  }

  const message = unconfirmed ? "Your plan isn't confirmed yet" : `Nothing planned for ${emptyDateLabel}`;

  return (
    <Card variant="outlined">
      <View style={{ alignItems: 'center', gap: theme.spacing.md }}>
        <Text style={{ color: theme.roles.textMuted, textAlign: 'center', fontSize: theme.typography.fontSize.base }}>{message}</Text>
        {isToday && (
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            <Button onPress={onPlanDay} size="small">
              Plan Your Day
            </Button>
            {unconfirmed && (
              <Button onPress={onConfirmPlan} size="small" variant="secondary" loading={isConfirming}>
                Looks good
              </Button>
            )}
          </View>
        )}
      </View>
    </Card>
  );
};
