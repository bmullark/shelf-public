import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { X, CheckSquare } from 'lucide-react-native';
import type { RolloverAction, RolloverItem } from '@indy-kitty/shared';

export type RolloverChoice = RolloverAction | 'dismiss';

interface RolloverItemCardProps {
  item: RolloverItem;
  choice?: RolloverChoice;
  onChoose: (choice: RolloverChoice) => void;
  onOpenLater: () => void;
  onUndo: () => void;
}

const sourceLabel = (item: RolloverItem): string => {
  if (item.source === 'yesterday_plan') return 'Yesterday';
  if (item.source === 'missed_recurring') return 'Recurring';
  if (typeof item.daysOverdue === 'number' && item.daysOverdue > 0) return `${item.daysOverdue}d overdue`;
  return 'Overdue';
};

/** One leftover item: Done / Today / Later, or — once chosen — the chosen
 *  state with an Undo (choices commit when the wizard finishes). */
export const RolloverItemCard: React.FC<RolloverItemCardProps> = ({ item, choice, onChoose, onOpenLater, onUndo }) => {
  const theme = useTheme();
  const pillColor =
    item.source === 'past_deadline' ? theme.roles.danger
      : item.source === 'yesterday_plan' ? theme.roles.accent
        : theme.roles.textMuted;
  const isChosen = choice !== undefined;
  const isStruck = choice === 'complete' || choice === 'dismiss';
  const meta: Record<RolloverChoice, { label: string; color: string }> = {
    complete: { label: 'Done', color: theme.roles.success },
    today: { label: 'Added to today', color: theme.roles.accentText },
    tomorrow: { label: 'Moved to tomorrow', color: theme.roles.textMuted },
    next_week: { label: 'Moved to next week', color: theme.roles.textMuted },
    dismiss: { label: 'Dismissed', color: theme.roles.textMuted },
  };
  const button = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: theme.borderRadius.sm,
    backgroundColor: theme.roles.surface,
  };
  const buttonText = { fontSize: theme.typography.fontSize.sm, color: theme.roles.text };

  return (
    <Card variant="outlined">
      <View style={{ gap: theme.spacing.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
          <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: theme.borderRadius.sm, backgroundColor: pillColor + '22' }}>
            <Text style={{ fontSize: theme.typography.fontSize.xs, fontFamily: theme.typography.fontFamily.medium, color: pillColor }}>
              {sourceLabel(item)}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            style={{
              flex: 1,
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.medium,
              color: isChosen ? theme.roles.textMuted : theme.roles.text,
              textDecorationLine: isStruck ? 'line-through' : 'none',
            }}
          >
            {item.task.title}
          </Text>
          {!isChosen && (
            <Pressable onPress={() => onChoose('dismiss')} style={{ padding: 2 }} hitSlop={8}>
              <X size={16} color={theme.roles.textMuted} />
            </Pressable>
          )}
        </View>
        {choice ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
              {choice === 'complete' && <CheckSquare size={16} color={meta[choice].color} />}
              <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.medium, color: meta[choice].color }}>
                {meta[choice].label}
              </Text>
            </View>
            <Pressable onPress={onUndo} style={{ ...button, flex: undefined, paddingHorizontal: 12 }}>
              <Text style={buttonText}>Undo</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
            <Pressable onPress={() => onChoose('complete')} style={button}>
              <Text style={buttonText}>Done</Text>
            </Pressable>
            <Pressable onPress={() => onChoose('today')} style={button}>
              <Text style={buttonText}>Today</Text>
            </Pressable>
            <Pressable onPress={onOpenLater} style={button}>
              <Text style={buttonText}>Later ▾</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Card>
  );
};
