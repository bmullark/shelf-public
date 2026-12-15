/**
 * The app's themed replacement for React Native's `Alert.alert`: same arguments, drawn
 * by a {@link DialogHost} in the current theme instead of the OS dialog. Dialogs queue
 * and show one at a time.
 *
 * Hosts stack: the app mounts one at its root, and Modal / BottomSheet mount one inside
 * while open, because on iOS a dialog can only appear over an open modal from inside it.
 * The most recently mounted host (the innermost open overlay) draws the dialog.
 */
export interface DialogButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

export interface DialogRequest {
  title: string;
  message?: string;
  buttons: DialogButton[];
}

type Listener = (current: DialogRequest | null) => void;

let queue: DialogRequest[] = [];
let hosts: Listener[] = [];

const emit = () => {
  const top = hosts[hosts.length - 1];
  for (const h of hosts) h(h === top ? queue[0] ?? null : null);
};

export const showDialog = (title: string, message?: string, buttons?: DialogButton[]): void => {
  queue = [...queue, { title, message, buttons: buttons?.length ? buttons : [{ text: 'OK' }] }];
  if (queue.length === 1) emit();
};

/** A button was pressed (or the backdrop dismissed the dialog): close it, then run the button's action. */
export const resolveDialog = (button?: DialogButton): void => {
  queue = queue.slice(1);
  emit();
  button?.onPress?.();
};

export const registerDialogHost = (host: Listener): (() => void) => {
  hosts = [...hosts, host];
  emit();
  return () => {
    hosts = hosts.filter((h) => h !== host);
    emit();
  };
};

/** Tapping outside: the Cancel button if there is one, the only button if there's one, else nothing. */
export const backdropButton = (buttons: DialogButton[]): DialogButton | null =>
  buttons.find((b) => b.style === 'cancel') ?? (buttons.length === 1 ? buttons[0] : null);

/** Tests only: forget queued dialogs and hosts. */
export const resetDialogs = (): void => {
  queue = [];
  hosts = [];
};
