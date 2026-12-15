import React, { useState } from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import type { RolloverItem } from '@indy-kitty/shared';
import { RolloverItemCard, type RolloverChoice } from './RolloverItemCard';

const PREVIEW_COUNT = 5;

interface RolloverReviewSectionProps {
  items: RolloverItem[];
  choices: Record<string, RolloverChoice>;
  onChoose: (taskId: string, choice: RolloverChoice) => void;
  onUndo: (taskId: string) => void;
}

/** "Left over from yesterday": each item gets a deferred choice the wizard
 *  commits on finish. */
export const RolloverReviewSection: React.FC<RolloverReviewSectionProps> = ({ items, choices, onChoose, onUndo }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [showAll, setShowAll] = useState(false);
  const [laterTaskId, setLaterTaskId] = useState<string | null>(null);

  if (items.length === 0) return null;
  const visible = showAll ? items : items.slice(0, PREVIEW_COUNT);
  const hidden = items.length - visible.length;

  const choose = (taskId: string, choice: RolloverChoice) => {
    setLaterTaskId(null);
    onChoose(taskId, choice);
  };

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text, marginBottom: theme.spacing.md }}>
        Left over from yesterday ({items.length})
      </Text>
      <View style={{ gap: theme.spacing.xs }}>
        {visible.map((item) => (
          <RolloverItemCard
            key={item.task._id}
            item={item}
            choice={choices[item.task._id]}
            onChoose={(choice) => choose(item.task._id, choice)}
            onOpenLater={() => setLaterTaskId(item.task._id)}
            onUndo={() => onUndo(item.task._id)}
          />
        ))}
      </View>
      {hidden > 0 && (
        <Pressable onPress={() => setShowAll(true)} style={{ alignSelf: 'center', paddingVertical: theme.spacing.sm }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText, fontFamily: theme.typography.fontFamily.medium }}>
            Show {hidden} more
          </Text>
        </Pressable>
      )}
      {showAll && items.length > PREVIEW_COUNT && (
        <Pressable onPress={() => setShowAll(false)} style={{ alignSelf: 'center', paddingVertical: theme.spacing.sm }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Show less</Text>
        </Pressable>
      )}

      <Modal visible={laterTaskId !== null} transparent animationType="fade" onRequestClose={() => setLaterTaskId(null)}>
        <Pressable onPress={() => setLaterTaskId(null)} style={{ flex: 1, backgroundColor: theme.roles.scrim, justifyContent: 'flex-end' }}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{
              backgroundColor: theme.roles.bg,
              borderTopLeftRadius: theme.borderRadius.lg,
              borderTopRightRadius: theme.borderRadius.lg,
              padding: theme.spacing.lg,
              paddingBottom: insets.bottom + theme.spacing.lg,
              gap: theme.spacing.sm,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.xs }}>Move to</Text>
            {(['tomorrow', 'next_week'] as const).map((value) => (
              <Pressable
                key={value}
                onPress={() => laterTaskId && choose(laterTaskId, value)}
                style={{ paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.md, borderRadius: theme.borderRadius.md, backgroundColor: theme.roles.surface }}
              >
                <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
                  {value === 'tomorrow' ? 'Tomorrow' : 'Next week'}
                </Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setLaterTaskId(null)} style={{ paddingVertical: theme.spacing.md, alignItems: 'center' }}>
              <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};
