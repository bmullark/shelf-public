import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface FormSectionProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
}

/** A white card grouping related fields: the same surface as the workout builder's sections. */
export const FormSection: React.FC<FormSectionProps> = ({ title, description, children }) => {
  const theme = useTheme();
  return (
    <View
      style={{
        marginBottom: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.lg,
        gap: theme.spacing.lg,
      }}
    >
      {title ? (
        <View>
          <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
            {title}
          </Text>
          {description ? (
            <Text style={{ marginTop: theme.spacing.xs, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              {description}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
};
