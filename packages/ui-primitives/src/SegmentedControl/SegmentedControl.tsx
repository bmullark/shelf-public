import React from 'react';
import { View, Text, Pressable, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export interface SegmentedControlOption<T extends string> {
  label: string;
  value: T;
}

export interface SegmentedControlProps<T extends string> {
  options: SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: ViewStyle;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.roles.surface,
          borderRadius: theme.shape.radiusCard,
          padding: theme.spacing.xs / 2,
        },
        style,
      ]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[
              styles.segment,
              {
                borderRadius: theme.borderRadius.md,
                paddingVertical: theme.spacing.sm,
                backgroundColor: selected
                  ? theme.roles.accent
                  : theme.colors.transparent,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={{
                color: selected
                  ? theme.roles.textOnAccent
                  : theme.roles.textMuted,
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                textAlign: 'center',
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
