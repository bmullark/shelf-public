import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** A thin bar, 0–1. `complete` turns it to the success colour. */
export const CircleProgressBar: React.FC<{ ratio: number; complete?: boolean }> = ({ ratio, complete }) => {
  const theme = useTheme();
  const pct = `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%` as const;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      style={{ height: 6, borderRadius: theme.shape.radiusChip, backgroundColor: theme.roles.surfaceSunken, overflow: 'hidden' }}
    >
      <View style={{ width: pct, height: '100%', backgroundColor: complete ? theme.roles.success : theme.roles.accent }} />
    </View>
  );
};
