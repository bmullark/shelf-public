import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** A list's description under its page header. Nothing when it has none. */
export const ListDescription: React.FC<{ description?: string }> = ({ description }) => {
  const theme = useTheme();
  if (!description?.trim()) return null;
  return (
    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginTop: theme.spacing.sm, lineHeight: theme.typography.fontSize.sm * 1.4 }}>
      {description.trim()}
    </Text>
  );
};
