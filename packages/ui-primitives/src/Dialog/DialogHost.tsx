import React, { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';
import { backdropButton, registerDialogHost, resolveDialog, type DialogRequest } from './dialogStore';
import { DialogCard } from './DialogCard';

/** Draws dialogs opened with `showDialog` when it's the innermost host. The app mounts one
 *  over its navigator; Modal, BottomSheet and other overlays mount their own while open. */
export const DialogHost: React.FC = () => {
  const [current, setCurrent] = useState<DialogRequest | null>(null);
  useEffect(() => registerDialogHost(setCurrent), []);

  const dismiss = () => {
    const b = current && backdropButton(current.buttons);
    if (b) resolveDialog(b);
  };

  // Android back closes the dialog (as Cancel), not the screen behind it.
  useEffect(() => {
    if (!current) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  });

  if (!current) return null;
  return <DialogCard title={current.title} message={current.message} buttons={current.buttons} onPress={resolveDialog} onDismiss={dismiss} />;
};
