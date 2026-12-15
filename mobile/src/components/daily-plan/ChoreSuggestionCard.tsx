import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check, Plus } from 'lucide-react-native';
import { lastDoneLabel, rankingHint, type ChoreSuggestionsResponse } from '@indy-kitty/shared';

type Suggestion = NonNullable<ChoreSuggestionsResponse['longChore']>;

interface ChoreSuggestionCardProps {
  suggestion: Suggestion;
  eyebrow?: string;
  added: boolean;
  onAdd: (taskId: string) => void;
}

/** One suggested chore; tap to add it to the day's plan. */
export const ChoreSuggestionCard: React.FC<ChoreSuggestionCardProps> = ({ suggestion, eyebrow, added, onAdd }) => {
  const theme = useTheme();
  const { task } = suggestion;
  const hint = rankingHint(suggestion);
  const small = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted };

  return (
    <Pressable
      onPress={() => !added && onAdd(task._id)}
      accessibilityRole="button"
      accessibilityLabel={added ? `${task.title}, added` : `Add ${task.title} to today`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        backgroundColor: theme.roles.surface,
        borderRadius: theme.borderRadius.md,
        padding: theme.spacing.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.borderStrong,
      }}
    >
      <View style={{ flex: 1 }}>
        {eyebrow && (
          <Text style={{ ...small, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.accentText, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            {eyebrow}
          </Text>
        )}
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {task.title}
        </Text>
        <Text style={small}>
          {task.effort ? `${task.effort} min · ` : ''}
          {lastDoneLabel(suggestion.daysSinceCompletion)}
        </Text>
        {hint && <Text style={{ ...small, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.accentText }}>{hint}</Text>}
      </View>
      {added ? <Check size={18} color={theme.roles.accentText} /> : <Plus size={18} color={theme.roles.accentText} />}
    </Pressable>
  );
};
