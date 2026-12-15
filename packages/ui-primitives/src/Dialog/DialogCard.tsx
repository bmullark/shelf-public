import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { DialogButton } from './dialogStore';

interface DialogCardProps {
  title: string;
  message?: string;
  buttons: DialogButton[];
  onPress: (button: DialogButton) => void;
  /** Tap outside, or Android back (the host listens). */
  onDismiss: () => void;
}

/**
 * A themed dialog drawn over whatever it's mounted in (absolute fill, no native modal of
 * its own, so it never fights another modal for the screen): title, message and buttons. Cancel is outlined, Destructive
 * fills with the danger colour, the last other button with the accent (earlier ones
 * are outlined in the accent). Two buttons sit side by side; more stack.
 */
export const DialogCard: React.FC<DialogCardProps> = ({ title, message, buttons, onPress, onDismiss }) => {
  const theme = useTheme();
  const primary = [...buttons].reverse().find((b) => b.style !== 'cancel');
  const stacked = buttons.length > 2;

  const buttonStyle = (b: DialogButton) => {
    const filled = b.style === 'destructive' || b === primary;
    return {
      fill: b.style === 'destructive' ? theme.roles.danger : filled ? theme.roles.accent : 'transparent',
      border: b.style === 'destructive' ? theme.roles.danger : filled ? theme.roles.accent : b.style === 'cancel' ? theme.roles.borderStrong : theme.roles.accent,
      text: filled ? theme.roles.textOnAccent : b.style === 'cancel' ? theme.roles.textMuted : theme.roles.accentText,
    };
  };

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]}>
      <Pressable style={{ flex: 1, backgroundColor: theme.roles.scrim, justifyContent: 'center', padding: theme.spacing.xl }} onPress={onDismiss}>
        <View
          accessibilityRole="alert"
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.shape.radiusModal,
            padding: theme.spacing.lg,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.borderStrong,
          }}
          onStartShouldSetResponder={() => true}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.lg,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              marginBottom: message ? theme.spacing.sm : theme.spacing.lg,
            }}
          >
            {title}
          </Text>
          {message ? (
            <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, marginBottom: theme.spacing.lg, lineHeight: 22 }}>{message}</Text>
          ) : null}
          <View style={{ flexDirection: stacked ? 'column-reverse' : 'row', gap: theme.spacing.sm }}>
            {buttons.map((b) => {
              const s = buttonStyle(b);
              return (
                <Pressable
                  key={b.text}
                  accessibilityRole="button"
                  onPress={() => onPress(b)}
                  style={{
                    flex: stacked ? undefined : 1,
                    paddingVertical: theme.spacing.md,
                    alignItems: 'center',
                    backgroundColor: s.fill,
                    borderWidth: theme.shape.borderWidth,
                    borderColor: s.border,
                    borderRadius: theme.shape.radiusControl,
                  }}
                >
                  <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: s.text }}>{b.text}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </Pressable>
    </View>
  );
};
