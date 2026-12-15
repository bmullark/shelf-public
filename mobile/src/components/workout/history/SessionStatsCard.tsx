import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CheckCircle2 } from 'lucide-react-native';

interface SessionStatsCardProps {
  stats: { label: string; value: string }[];
}

/** "Workout complete" banner with a row of headline numbers. */
export const SessionStatsCard: React.FC<SessionStatsCardProps> = ({ stats }) => {
  const theme = useTheme();
  return (
    <View style={{ backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, gap: theme.spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <CheckCircle2 size={20} color={theme.roles.success} />
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          Workout complete
        </Text>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xl }}>
        {stats.map((s) => (
          <View key={s.label}>
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: 2 }}>{s.label}</Text>
            <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.accentText }}>{s.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};
