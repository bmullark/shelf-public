import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  /** Margin along the main axis (top/bottom for horizontal). */
  spacing?: number;
  style?: ViewStyle;
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  spacing,
  style,
}) => {
  const theme = useTheme();
  const isHorizontal = orientation === 'horizontal';

  return (
    <View
      style={[
        isHorizontal
          ? { height: StyleSheet.hairlineWidth, alignSelf: 'stretch' }
          : { width: StyleSheet.hairlineWidth, alignSelf: 'stretch' },
        { backgroundColor: theme.roles.borderStrong },
        spacing != null &&
          (isHorizontal
            ? { marginVertical: spacing }
            : { marginHorizontal: spacing }),
        style,
      ]}
    />
  );
};
