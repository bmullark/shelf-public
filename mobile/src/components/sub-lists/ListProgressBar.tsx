import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** A thin bar showing how much of a list is done. */
export const ListProgressBar: React.FC<{ done: number; total: number }> = ({ done, total }) => {
  const theme = useTheme();
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={{ height: 4, borderRadius: theme.borderRadius.full, backgroundColor: theme.roles.accentSoft, overflow: 'hidden', marginTop: theme.spacing.xs }}
    >
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: theme.roles.accent }} />
    </View>
  );
};
