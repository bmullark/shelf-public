import React from 'react';
import { Pressable, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface FabProps {
  /** Icon element, e.g. <Plus size={24} color={...} />. */
  children: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  /** Distance from the bottom/right edges; pass safe-area inset + margin. */
  offset?: { bottom?: number; right?: number };
  style?: ViewStyle;
}

export const Fab: React.FC<FabProps> = ({
  children,
  onPress,
  accessibilityLabel,
  size = 56,
  offset,
  style,
}) => {
  const theme = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.fab,
        {
          width: size,
          height: size,
          borderRadius: theme.borderRadius.full,
          backgroundColor: theme.roles.accent,
          bottom: offset?.bottom ?? theme.spacing['2xl'],
          right: offset?.right ?? theme.spacing.xl,
          opacity: pressed ? 0.85 : 1,
          ...theme.shadows.lg,
        },
        style,
      ]}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
