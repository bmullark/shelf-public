import React from 'react';
import {
  Modal as RNModal,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { DialogHost } from '../Dialog/DialogHost';
import { X } from 'lucide-react-native';

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  showCloseButton?: boolean;
  containerStyle?: ViewStyle;
  contentStyle?: ViewStyle;
  titleStyle?: TextStyle;
}

export const Modal: React.FC<ModalProps> = ({
  visible,
  onClose,
  title,
  children,
  showCloseButton = true,
  containerStyle,
  contentStyle,
  titleStyle,
}) => {
  const theme = useTheme();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[
          styles.overlay,
          { backgroundColor: theme.roles.scrim },
          containerStyle,
        ]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.content,
            {
              backgroundColor: theme.roles.bg,
              borderRadius: theme.shape.radiusModal,
              padding: theme.spacing['2xl'],
              ...theme.shadows.lg,
            },
            contentStyle,
          ]}
          onPress={(e) => e.stopPropagation()}
        >
          {showCloseButton && (
            <Pressable
              onPress={onClose}
              style={[
                styles.closeButton,
                {
                  top: theme.spacing.md,
                  right: theme.spacing.md,
                },
              ]}
            >
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          )}
          {title && (
            <Text
              style={[
                styles.title,
                {
                  color: theme.roles.text,
                  fontSize: theme.typography.fontSize.xl,
                  fontFamily: theme.typography.fontFamily.semibold,
                  marginBottom: theme.spacing.lg,
                },
                titleStyle,
              ]}
            >
              {title}
            </Text>
          )}
          {children}
        </Pressable>
      </Pressable>
      {/* On iOS a dialog can only appear over an open modal from inside it. */}
      {visible && <DialogHost />}
    </RNModal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '90%',
    maxWidth: 500,
    maxHeight: '80%',
  },
  closeButton: {
    position: 'absolute',
    zIndex: 1,
  },
  title: {},
});
