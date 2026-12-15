import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '../Button/Button';

export interface EmptyStateProps {
  title: string;
  message?: string;
  /** Optional illustrative icon, e.g. <Inbox size={48} color={...} />. */
  icon?: React.ReactNode;
  /** Optional primary call-to-action. */
  action?: { label: string; onPress: () => void };
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  message,
  icon,
  action,
  style,
}) => {
  const theme = useTheme();

  return (
    <View style={[styles.container, { padding: theme.spacing['2xl'] }, style]}>
      {icon && <View style={{ marginBottom: theme.spacing.lg }}>{icon}</View>}
      <Text
        style={{
          color: theme.roles.text,
          fontSize: theme.typography.fontSize.lg,
          fontFamily: theme.typography.fontFamily.semibold,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      {message && (
        <Text
          style={{
            color: theme.roles.textSubtle,
            fontSize: theme.typography.fontSize.md,
            textAlign: 'center',
            marginTop: theme.spacing.sm,
          }}
        >
          {message}
        </Text>
      )}
      {action && (
        <View style={{ marginTop: theme.spacing.xl }}>
          <Button onPress={action.onPress}>{action.label}</Button>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
