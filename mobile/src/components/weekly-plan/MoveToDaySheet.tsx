import React from 'react';
import { Text, Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { DAYS_OF_WEEK } from './days';

interface MoveToDaySheetProps {
  visible: boolean;
  activeDay: number;
  onClose: () => void;
  onSelectDay: (day: number) => void;
}

/** Bottom sheet listing the week's days (Monday-first) to move a planned task to. */
export const MoveToDaySheet: React.FC<MoveToDaySheetProps> = ({ visible, activeDay, onClose, onSelectDay }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: theme.roles.scrim, justifyContent: 'flex-end' }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{
            backgroundColor: theme.roles.bg,
            borderTopLeftRadius: theme.borderRadius.lg,
            borderTopRightRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
            paddingBottom: insets.bottom + theme.spacing.lg,
            gap: theme.spacing.xs,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.xs }}>
            Move to
          </Text>
          {DAYS_OF_WEEK.map((day) => (
            <Pressable
              key={day.index}
              onPress={() => onSelectDay(day.index)}
              style={{
                paddingVertical: theme.spacing.md,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.borderRadius.md,
                backgroundColor:
                  day.index === activeDay ? theme.roles.accent + '22' : theme.roles.surface,
              }}
            >
              <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
                {day.name}
              </Text>
            </Pressable>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
};
