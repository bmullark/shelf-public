import React from 'react';
import { Pressable, View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronRight } from 'lucide-react-native';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Leading element, typically an icon. */
  leading?: React.ReactNode;
  /** Trailing element (value text, switch, etc.); replaces the chevron. */
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** Show a chevron to signal navigation. Ignored when `trailing` is set. */
  showChevron?: boolean;
  /** Render the title in the error colour (e.g. "Delete account", "Log out"). */
  destructive?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}

export const ListRow: React.FC<ListRowProps> = ({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  showChevron = false,
  destructive = false,
  disabled = false,
  style,
}) => {
  const theme = useTheme();

  const titleColor = destructive ? theme.roles.danger : theme.roles.text;

  const content = (
    <>
      {leading && (
        <View style={{ marginRight: theme.spacing.md }}>{leading}</View>
      )}
      <View style={styles.textWrap}>
        <Text
          style={{
            color: titleColor,
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.medium,
          }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            style={{
              color: theme.roles.textSubtle,
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.regular,
              marginTop: 2,
            }}
          >
            {subtitle}
          </Text>
        )}
      </View>
      {trailing ??
        (showChevron && (
          <ChevronRight size={20} color={theme.roles.textSubtle} />
        ))}
    </>
  );

  const rowStyle: ViewStyle = {
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    opacity: disabled ? 0.4 : 1,
  };

  if (!onPress) {
    return <View style={[styles.row, rowStyle, style]}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.row,
        rowStyle,
        pressed && { backgroundColor: theme.roles.surface },
        style,
      ]}
    >
      {content}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
  },
});
