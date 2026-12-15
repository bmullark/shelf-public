import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Award } from 'lucide-react-native';
import { formatWeight, type ExerciseHistory, type User } from '@indy-kitty/shared';

interface PersonalBestCardProps {
  best?: ExerciseHistory['personalBest'];
  user: User | null | undefined;
  unit: string;
}

/** Max weight / reps / volume for an exercise; nothing when none are recorded. */
export const PersonalBestCard: React.FC<PersonalBestCardProps> = ({ best, user, unit }) => {
  const theme = useTheme();
  const stats = [
    best?.weight?.value != null && { label: 'Max weight', value: formatWeight(best.weight.value, user ?? null) },
    best?.reps?.value != null && { label: 'Max reps', value: String(best.reps.value) },
    best?.volume?.value != null && { label: 'Max volume', value: `${Math.round(best.volume.value)} ${unit}` },
  ].filter(Boolean) as { label: string; value: string }[];
  if (stats.length === 0) return null;

  return (
    <View style={{ backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
        <Award size={18} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          Personal best
        </Text>
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.xl }}>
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
