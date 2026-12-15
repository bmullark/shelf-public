import React from 'react';
import {
  Modal as RNModal,
  View,
  Text,
  Pressable,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { DialogHost } from '../Dialog/DialogHost';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  /** Safe-area bottom inset from the app (keeps the library safe-area-free). */
  bottomInset?: number;
  contentStyle?: ViewStyle;
}

/**
 * A slide-up sheet anchored to the bottom of the screen, dimmed behind. The
 * generic container that pickers/menus compose on top of (see SelectModal).
 */
export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  title,
  children,
  bottomInset = 0,
  contentStyle,
}) => {
  const theme = useTheme();

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: theme.roles.scrim }]}
        onPress={onClose}
      >
        <Pressable
          // Stop taps inside the sheet from closing it.
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.roles.bg,
              borderTopLeftRadius: theme.shape.radiusModal,
              borderTopRightRadius: theme.shape.radiusModal,
              paddingTop: theme.spacing.md,
              paddingBottom: bottomInset + theme.spacing.lg,
              paddingHorizontal: theme.spacing.lg,
            },
            contentStyle,
          ]}
        >
          <View
            style={[
              styles.grabber,
              { backgroundColor: theme.roles.borderStrong },
            ]}
          />
          {title && (
            <Text
              style={{
                color: theme.roles.text,
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.bold,
                marginBottom: theme.spacing.lg,
              }}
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
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
  },
});
