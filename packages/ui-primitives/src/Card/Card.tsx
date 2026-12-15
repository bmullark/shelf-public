import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  style?: ViewStyle;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  style,
}) => {
  const theme = useTheme();

  const getCardStyle = () => {
    const baseStyle = {
      backgroundColor: theme.roles.bg,
      borderRadius: theme.shape.radiusCard,
      padding: theme.spacing.lg,
    };

    switch (variant) {
      case 'elevated':
        return {
          ...baseStyle,
          ...theme.shadows.md,
        };
      case 'outlined':
        return {
          ...baseStyle,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.colors.neutral[300],
        };
      case 'default':
      default:
        return baseStyle;
    }
  };

  return (
    <View style={[styles.card, getCardStyle(), style]}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {},
});
