import React from 'react';
import { Modal } from 'react-native';
import { DialogCard, type DialogButton } from '@indy-kitty/ui-primitives';

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  /** When provided, a secondary cancel button is shown. */
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  destructive?: boolean;
}

/**
 * A themed confirm / acknowledgement dialog driven by `visible`, for screens that hold
 * the open state themselves. Same look as `showDialog` (both draw a DialogCard).
 */
export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = false,
}) => {
  const buttons: DialogButton[] = [
    ...(cancelLabel ? [{ text: cancelLabel, style: 'cancel' as const, onPress: onCancel }] : []),
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ];
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel ?? onConfirm}>
      <DialogCard title={title} message={message} buttons={buttons} onPress={(b) => b.onPress?.()} onDismiss={onCancel ?? onConfirm} />
    </Modal>
  );
};
