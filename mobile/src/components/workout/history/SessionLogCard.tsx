import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronRight, Repeat } from 'lucide-react-native';
import { formatWeight, type ExerciseLog, type User } from '@indy-kitty/shared';
import type { SwapContext } from '../../../utils/exerciseSwap';

interface SessionLogCardProps {
  /** Card heading: the date (exercise history) or the exercise (session overview). */
  title: string;
  log: ExerciseLog;
  user: User | null | undefined;
  /** e.g. "820 kg total". */
  meta?: string;
  swap?: SwapContext | null;
  /** Makes the card tappable with a chevron (e.g. open the exercise's progress). */
  onPress?: () => void;
}

/** One exercise's logged sets: "Set 1 · 40 kg × 8 reps · RPE 7". */
export const SessionLogCard: React.FC<SessionLogCardProps> = ({ title, log, user, meta, swap, onPress }) => {
  const theme = useTheme();
  const sets = log.sets.filter((s) => s.completed);

  const body = (
    <View style={{ backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {title}
        </Text>
        {meta ? <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{meta}</Text> : null}
        {onPress && <ChevronRight size={18} color={theme.roles.textMuted} />}
      </View>

      {swap && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            alignSelf: 'flex-start',
            paddingVertical: 2,
            paddingHorizontal: theme.spacing.sm,
            borderRadius: theme.borderRadius.sm,
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <Repeat size={12} color={theme.roles.accentText} />
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.accentText, fontFamily: theme.typography.fontFamily.medium }}>
            {swap.kind === 'swapped-to' ? `Swapped to ${swap.name}` : `Substitute for ${swap.name}`}
          </Text>
        </View>
      )}

      {log.skipped ? (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
          Skipped{log.skipReason ? ` — ${log.skipReason}` : ''}
        </Text>
      ) : sets.length === 0 ? (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>No sets logged</Text>
      ) : (
        sets.map((set, idx) => (
          <View
            key={`${set.setNumber}-${idx}`}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingVertical: theme.spacing.xs,
              borderBottomWidth: idx < sets.length - 1 ? 1 : 0,
              borderBottomColor: theme.roles.border,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, width: 44 }}>Set {idx + 1}</Text>
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
              {set.weight != null ? `${formatWeight(set.weight, user ?? null)} × ` : ''}
              {set.reps != null ? `${set.reps} reps` : '—'}
            </Text>
            {set.rpe != null && <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>RPE {set.rpe}</Text>}
          </View>
        ))
      )}
    </View>
  );

  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, view progress`}>
      {body}
    </Pressable>
  ) : (
    body
  );
};
