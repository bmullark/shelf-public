import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Sparkles, Clock } from 'lucide-react-native';
import { useGetChoreSuggestionsQuery } from '@indy-kitty/shared';
import { ChoreSuggestionCard } from './ChoreSuggestionCard';

type Effort = 5 | 10 | 15;

interface ChoreSuggestionsSectionProps {
  addedTaskIds: Set<string>;
  onAdd: (taskId: string) => void;
}

/** Plan-your-day: "Got a few minutes?" chore by time slot, plus the overdue long chore. */
export const ChoreSuggestionsSection: React.FC<ChoreSuggestionsSectionProps> = ({ addedTaskIds, onAdd }) => {
  const theme = useTheme();
  const { data } = useGetChoreSuggestionsQuery();
  const [effort, setEffort] = useState<Effort | null>(null);

  if (!data || (data.suggestions.length === 0 && !data.longChore)) return null;
  const buckets = ([5, 10, 15] as const).filter((m) => data.suggestions.some((s) => s.effortBucket === m));
  const picked = effort ? data.suggestions.find((s) => s.effortBucket === effort) : undefined;

  return (
    <View style={{ marginBottom: theme.spacing.xl, gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
        <Sparkles size={18} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          Got a few minutes?
        </Text>
      </View>

      {buckets.length > 0 && (
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          {buckets.map((mins) => {
            const active = effort === mins;
            return (
              <Pressable
                key={mins}
                onPress={() => setEffort(active ? null : mins)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 4,
                  paddingVertical: theme.spacing.sm,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
                  backgroundColor: active ? theme.roles.accent : theme.roles.surface,
                }}
              >
                <Clock size={12} color={active ? theme.roles.textOnAccent : theme.roles.textMuted} />
                <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: active ? theme.roles.textOnAccent : theme.roles.text }}>
                  {mins} min
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {picked && <ChoreSuggestionCard suggestion={picked} added={addedTaskIds.has(picked.task._id)} onAdd={onAdd} />}
      {data.longChore && (
        <ChoreSuggestionCard
          suggestion={data.longChore}
          eyebrow="Overdue chore"
          added={addedTaskIds.has(data.longChore.task._id)}
          onAdd={onAdd}
        />
      )}
    </View>
  );
};
