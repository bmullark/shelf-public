import React from 'react';
import { Pressable, View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check } from 'lucide-react-native';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  size?: 'small' | 'medium' | 'large';
  style?: ViewStyle;
  labelStyle?: TextStyle;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  disabled = false,
  size = 'medium',
  style,
  labelStyle,
}) => {
  const theme = useTheme();

  const getSize = () => {
    switch (size) {
      case 'small':
        return 16;
      case 'medium':
        return 20;
      case 'large':
        return 24;
      default:
        return 20;
    }
  };

  const boxSize = getSize();

  return (
    <Pressable
      onPress={() => !disabled && onChange(!checked)}
      disabled={disabled}
      style={[styles.container, style]}
    >
      <View
        style={[
          styles.checkbox,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: theme.borderRadius.sm,
            borderWidth: theme.shape.borderWidthStrong,
            borderColor: checked
              ? theme.roles.accent
              : theme.colors.neutral[400],
            backgroundColor: checked
              ? theme.roles.accent
              : theme.roles.bg,
            opacity: disabled ? 0.5 : 1,
          },
        ]}
      >
        {checked && (
          <Check
            size={boxSize * 0.75}
            color={theme.roles.textOnAccent}
            strokeWidth={3}
          />
        )}
      </View>
      {label && (
        <Text
          style={[
            styles.label,
            {
              color: theme.roles.text,
              fontSize: theme.typography.fontSize.base,
              opacity: disabled ? 0.5 : 1,
            },
            labelStyle,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    marginLeft: 8,
  },
});
