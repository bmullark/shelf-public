import { useEffect, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { settleDialog, subscribeDialogs, type DialogRequest } from './dialogs';

/** Draws `confirmDialog` / `alertDialog` in the theme. Mount once. */
export const DialogHost = () => {
  const [current, setCurrent] = useState<DialogRequest | null>(null);
  useEffect(() => subscribeDialogs(setCurrent), []);
  if (!current) return null;
  const isConfirm = Boolean(current.confirmLabel);

  return (
    <Modal
      open
      onClose={() => settleDialog(false)}
      title={current.title}
      size="sm"
      footer={
        isConfirm ? (
          <>
            <Button variant="secondary" onClick={() => settleDialog(false)}>Cancel</Button>
            <Button variant={current.destructive ? 'danger' : 'primary'} onClick={() => settleDialog(true)} autoFocus>
              {current.confirmLabel}
            </Button>
          </>
        ) : (
          <Button onClick={() => settleDialog(true)} autoFocus>OK</Button>
        )
      }
    >
      {current.message && <p>{current.message}</p>}
    </Modal>
  );
};
