import React from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import type { LucideIcon } from 'lucide-react-native';

export interface WorkoutAction {
  key: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  destructive?: boolean;
  /** Draw a divider above this action. */
  separated?: boolean;
}

interface WorkoutActionSheetProps {
  visible: boolean;
  actions: WorkoutAction[];
  onClose: () => void;
}

/** Bottom sheet of session actions. Closes itself before running an action. */
export const WorkoutActionSheet: React.FC<WorkoutActionSheetProps> = ({ visible, actions, onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.roles.scrim }} onPress={onClose}>
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: theme.roles.bg,
            borderTopLeftRadius: theme.borderRadius.lg,
            borderTopRightRadius: theme.borderRadius.lg,
            paddingTop: theme.spacing.lg,
            paddingBottom: insets.bottom + theme.spacing.lg,
          }}
        >
          {actions.map(({ key, label, icon: Icon, onPress, destructive, separated }) => {
            const color = destructive ? theme.roles.danger : theme.roles.text;
            return (
              <React.Fragment key={key}>
                {separated && (
                  <View style={{ height: 1, backgroundColor: theme.roles.borderStrong, marginVertical: theme.spacing.sm, marginHorizontal: theme.spacing.xl }} />
                )}
                <Pressable
                  onPress={() => { onClose(); onPress(); }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.xl }}
                >
                  <Icon size={18} color={destructive ? theme.roles.danger : theme.roles.textMuted} />
                  <Text style={{ fontSize: theme.typography.fontSize.base, color }}>{label}</Text>
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </Pressable>
    </Modal>
  );
};
