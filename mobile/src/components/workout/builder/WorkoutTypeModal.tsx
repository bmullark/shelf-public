import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { WorkoutType } from '@indy-kitty/shared';

interface WorkoutTypeModalProps {
  visible: boolean;
  value: WorkoutType;
  onSelect: (type: WorkoutType) => void;
  onClose: () => void;
}

const OPTIONS: { type: WorkoutType; title: string; description: string }[] = [
  {
    type: 'standard',
    title: 'Standard (Sets & Reps)',
    description: 'Traditional workout with sets, reps, and rest periods',
  },
  {
    type: 'circuit',
    title: 'Circuit (Time-based)',
    description: 'Timed exercises performed in sequence with repeatable rounds',
  },
];

/** Modal for choosing between a standard (sets/reps) or circuit (timed) workout. */
export const WorkoutTypeModal: React.FC<WorkoutTypeModalProps> = ({
  visible,
  value,
  onSelect,
  onClose,
}) => {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={{
          flex: 1,
          backgroundColor: theme.roles.scrim,
          justifyContent: 'center',
          padding: 20,
        }}
        onPress={onClose}
      >
        <View
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
          }}
          onStartShouldSetResponder={() => true}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.lg,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              marginBottom: theme.spacing.lg,
            }}
          >
            Select Workout Type
          </Text>

          {OPTIONS.map((option, index) => {
            const active = value === option.type;
            return (
              <Pressable
                key={option.type}
                onPress={() => {
                  onSelect(option.type);
                  onClose();
                }}
                style={{
                  padding: theme.spacing.md,
                  backgroundColor: active ? theme.roles.accentSoft : theme.roles.surface,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: active ? 2 : 1,
                  borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
                  marginBottom: index < OPTIONS.length - 1 ? theme.spacing.sm : 0,
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.semibold,
                    // Selected sits on a light primary[100] background, so invert
                    // to a dark token to stay readable in the dark theme.
                    color: active ? theme.roles.textOnAccent : theme.roles.text,
                    marginBottom: theme.spacing.xs,
                  }}
                >
                  {option.title}
                </Text>
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.sm,
                    color: active ? theme.colors.neutral[700] : theme.roles.textMuted,
                  }}
                >
                  {option.description}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
};
