import React from 'react';
import { View, Text, Pressable, Modal } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ArrowRightCircle, MinusCircle, EyeOff, Eye } from 'lucide-react-native';

interface ShelfItemActionSheetProps {
  visible: boolean;
  title?: string;
  onPushToTomorrow: () => void;
  onClearFromDay: () => void;
  onClose: () => void;
  clearLabel: string;
  /** Set to offer "Hide from circle" / "Show to circle". */
  hiddenFromCircle?: boolean;
  onToggleCircle?: () => void;
}

/** Long-press menu for a shelf item: move it to tomorrow, drop it from the day without completing, or hide it from your circle. */
export const ShelfItemActionSheet: React.FC<ShelfItemActionSheetProps> = ({
  visible,
  title,
  onPushToTomorrow,
  onClearFromDay,
  onClose,
  clearLabel,
  hiddenFromCircle,
  onToggleCircle,
}) => {
  const theme = useTheme();

  const row = (label: string, icon: React.ReactNode, onPress: () => void) => (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.md,
        minHeight: 48,
      }}
    >
      {icon}
      <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.roles.scrim, justifyContent: 'flex-end' }} onPress={onClose}>
        <View
          style={{
            backgroundColor: theme.roles.bg,
            borderTopLeftRadius: theme.borderRadius.lg,
            borderTopRightRadius: theme.borderRadius.lg,
            padding: theme.spacing.lg,
            paddingBottom: theme.spacing.xl,
          }}
          onStartShouldSetResponder={() => true}
        >
          {title ? (
            <Text
              numberOfLines={1}
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textMuted,
                marginBottom: theme.spacing.sm,
              }}
            >
              {title}
            </Text>
          ) : null}
          {row('Push to tomorrow', <ArrowRightCircle size={22} color={theme.roles.accentText} />, onPushToTomorrow)}
          {row(clearLabel, <MinusCircle size={22} color={theme.roles.textMuted} />, onClearFromDay)}
          {onToggleCircle &&
            row(
              hiddenFromCircle ? 'Show to my circle' : 'Hide from my circle',
              hiddenFromCircle ? <Eye size={22} color={theme.roles.textMuted} /> : <EyeOff size={22} color={theme.roles.textMuted} />,
              onToggleCircle
            )}
        </View>
      </Pressable>
    </Modal>
  );
};
