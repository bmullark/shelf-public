import React from 'react';
import { Modal, View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface SkipWarningModalProps {
  visible: boolean;
  onGoBack: () => void;
  onContinue: () => void;
}

export const SkipWarningModal: React.FC<SkipWarningModalProps> = ({ visible, onGoBack, onContinue }) => {
  const theme = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onGoBack}>
      <View
        style={{
          flex: 1,
          backgroundColor: theme.roles.scrim,
          justifyContent: 'center',
          alignItems: 'center',
          padding: theme.spacing.xl,
        }}
      >
        <View
          style={{
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            padding: theme.spacing.xl,
            width: '100%',
            maxWidth: 400,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.xl,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              marginBottom: theme.spacing.md,
            }}
          >
            Incomplete Sets
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              color: theme.roles.textMuted,
              lineHeight: 22,
              marginBottom: theme.spacing.xl,
            }}
          >
            Some sets are empty. Go back to fill them in, or continue without logging them.
          </Text>
          <View style={{ gap: theme.spacing.md }}>
            <Pressable
              onPress={onGoBack}
              style={{
                paddingVertical: theme.spacing.md,
                backgroundColor: theme.roles.accent,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Go Back
              </Text>
            </Pressable>
            <Pressable
              onPress={onContinue}
              style={{
                paddingVertical: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                alignItems: 'center',
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
              }}
            >
              <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
                Continue Anyway
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
