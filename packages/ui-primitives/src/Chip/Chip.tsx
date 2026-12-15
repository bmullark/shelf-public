import React from 'react';
import { Pressable, Text, StyleProp, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Extra text after the label, e.g. a count */
  trailing?: string | number;
  /** Small icon before the label (it takes the label's colour role). */
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * A toggleable pill for filters and single/multi-select. Same look and roles
 * as the web `Chip` (frontend/src/components/ui/Chip): outlined when off,
 * accent-tinted when on, shape from `theme.shape.radiusChip`.
 */
export const Chip: React.FC<ChipProps> = ({ label, selected = false, onPress, trailing, icon, style }) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={trailing !== undefined ? `${label} ${trailing}` : label}
      style={({ pressed }) => [
        {
          minHeight: theme.shape.controlHeightSm - 4,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.shape.radiusChip,
          borderWidth: theme.shape.borderWidth,
          borderColor: selected ? theme.roles.accent : theme.roles.borderStrong,
          backgroundColor: selected ? theme.roles.accentSoft : pressed ? theme.roles.surfaceHover : 'transparent',
        },
        style,
      ]}
    >
      {icon}
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: selected ? theme.roles.accentText : theme.roles.textMuted,
        }}
      >
        {trailing !== undefined ? `${label} ${trailing}` : label}
      </Text>
    </Pressable>
  );
};
