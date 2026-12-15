import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface SectionHeaderProps {
  title: string;
  /** Optional text action shown on the right (e.g. "See all"). */
  action?: { label: string; onPress: () => void };
  /** Arbitrary right-aligned content; takes precedence over `action`. */
  right?: React.ReactNode;
  style?: ViewStyle;
  titleStyle?: TextStyle;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  action,
  right,
  style,
  titleStyle,
}) => {
  const theme = useTheme();

  return (
    <View style={[styles.row, { marginBottom: theme.spacing.sm }, style]}>
      <Text
        style={[
          {
            color: theme.roles.textMuted,
            fontSize: theme.typography.fontSize.sm,
            fontFamily: theme.typography.fontFamily.semibold,
            letterSpacing: theme.typography.letterSpacing.wide,
            textTransform: 'uppercase',
          },
          titleStyle,
        ]}
      >
        {title}
      </Text>
      {right ??
        (action && (
          <Pressable onPress={action.onPress} accessibilityRole="button">
            <Text
              style={{
                color: theme.roles.accentText,
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.medium,
              }}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
