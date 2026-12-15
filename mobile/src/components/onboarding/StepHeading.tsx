import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** Title + supporting line at the top of each wizard step. */
export const StepHeading: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize['2xl'],
          fontFamily: theme.typography.fontFamily.bold,
          color: theme.roles.text,
        }}
      >
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>{subtitle}</Text>
      ) : null}
    </View>
  );
};
