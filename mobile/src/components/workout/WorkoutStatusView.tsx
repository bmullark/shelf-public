import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface WorkoutStatusViewProps {
  loading?: boolean;
  title: string;
  message?: string;
  onBack?: () => void;
}

/** Full-screen loading / error state for the workout player. */
export const WorkoutStatusView: React.FC<WorkoutStatusViewProps> = ({ loading, title, message, onBack }) => {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: loading ? 16 : 0, backgroundColor: theme.roles.surface }}>
      {loading && <ActivityIndicator size="large" color={theme.roles.accentText} />}
      <Text style={{ fontSize: theme.typography.fontSize.base, color: loading ? theme.roles.textMuted : theme.roles.danger, marginBottom: loading ? 0 : theme.spacing.sm }}>
        {title}
      </Text>
      {message && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, textAlign: 'center', marginTop: theme.spacing.sm }}>
          {message}
        </Text>
      )}
      {onBack && (
        <Pressable
          onPress={onBack}
          style={{ marginTop: theme.spacing.lg, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.xl, backgroundColor: theme.roles.accent, borderRadius: theme.borderRadius.md }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textOnAccent }}>Go Back</Text>
        </Pressable>
      )}
    </View>
  );
};
