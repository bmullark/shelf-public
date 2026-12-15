import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: 'small' | 'medium';
  /** `soft` is a tinted pill with coloured text, like the web `Badge`. */
  tone?: 'solid' | 'soft';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'default',
  size = 'medium',
  tone = 'solid',
  style,
  textStyle,
}) => {
  const theme = useTheme();

  const backgroundByVariant: Record<BadgeVariant, string> = {
    default: theme.colors.neutral[300],
    primary: theme.roles.accent,
    success: theme.roles.success,
    warning: theme.roles.warning,
    error: theme.roles.danger,
    info: theme.colors.info,
  };

  const softByVariant: Record<BadgeVariant, { bg: string; fg: string }> = {
    default: { bg: theme.roles.surfaceSunken, fg: theme.roles.textMuted },
    primary: { bg: theme.roles.accentSoft, fg: theme.roles.accentText },
    success: { bg: theme.roles.successSoft, fg: theme.roles.success },
    warning: { bg: theme.roles.warningSoft, fg: theme.roles.warning },
    error: { bg: theme.roles.dangerSoft, fg: theme.roles.danger },
    info: { bg: theme.roles.accentSoft, fg: theme.roles.info },
  };

  const soft = tone === 'soft';
  const backgroundColor = soft ? softByVariant[variant].bg : backgroundByVariant[variant];
  const textColor = soft ? softByVariant[variant].fg : theme.roles.textOnAccent;

  const isSmall = size === 'small';

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor,
          borderRadius: theme.shape.radiusChip,
          paddingVertical: isSmall ? theme.spacing.xs / 2 : theme.spacing.xs,
          paddingHorizontal: isSmall ? theme.spacing.sm : theme.spacing.md,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          {
            color: textColor,
            fontSize: isSmall ? theme.typography.fontSize.xs : theme.typography.fontSize.sm,
            fontFamily: theme.typography.fontFamily.semibold,
          },
          textStyle,
        ]}
      >
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
  },
});
