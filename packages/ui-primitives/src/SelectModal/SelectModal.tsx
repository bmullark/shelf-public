import React from 'react';
import { ScrollView, Pressable, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check } from 'lucide-react-native';
import { BottomSheet } from '../BottomSheet/BottomSheet';

export interface SelectOption<T extends string> {
  label: string;
  value: T;
  subtitle?: string;
  /** Optional leading element (icon, colour swatch, …). */
  icon?: React.ReactNode;
}

export interface SelectModalProps<T extends string> {
  visible: boolean;
  onClose: () => void;
  title?: string;
  options: SelectOption<T>[];
  selected: T[];
  onChange: (selected: T[]) => void;
  /** Multi-select keeps the sheet open and toggles; single-select closes on pick. */
  multiple?: boolean;
  bottomInset?: number;
}

/**
 * A list of choices in a BottomSheet. Single-select returns a one-item array and
 * auto-closes; multi-select toggles membership and stays open. Generic over a
 * string value type (typically an id or enum).
 */
export function SelectModal<T extends string>({
  visible,
  onClose,
  title,
  options,
  selected,
  onChange,
  multiple = false,
  bottomInset,
}: SelectModalProps<T>) {
  const theme = useTheme();

  const handlePress = (value: T) => {
    if (multiple) {
      onChange(
        selected.includes(value)
          ? selected.filter((v) => v !== value)
          : [...selected, value]
      );
    } else {
      onChange([value]);
      onClose();
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      bottomInset={bottomInset}
    >
      <ScrollView bounces={false}>
        {options.map((option) => {
          const isSelected = selected.includes(option.value);
          return (
            <Pressable
              key={option.value}
              onPress={() => handlePress(option.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.row,
                {
                  paddingVertical: theme.spacing.md,
                  borderRadius: theme.shape.radiusControl,
                  backgroundColor: pressed
                    ? theme.roles.surface
                    : theme.colors.transparent,
                },
              ]}
            >
              {option.icon && (
                <View style={{ marginRight: theme.spacing.md }}>{option.icon}</View>
              )}
              <View style={styles.textWrap}>
                <Text
                  style={{
                    color: theme.roles.text,
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: isSelected ? theme.typography.fontFamily.semibold : theme.typography.fontFamily.regular,
                  }}
                >
                  {option.label}
                </Text>
                {option.subtitle && (
                  <Text
                    style={{
                      color: theme.roles.textSubtle,
                      fontSize: theme.typography.fontSize.sm,
                      marginTop: 2,
                    }}
                  >
                    {option.subtitle}
                  </Text>
                )}
              </View>
              {isSelected && (
                <Check size={20} color={theme.roles.accentText} />
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  textWrap: {
    flex: 1,
  },
});
