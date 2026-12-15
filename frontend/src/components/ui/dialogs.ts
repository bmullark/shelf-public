/**
 * Themed stand-ins for the browser's `alert` and `confirm`, drawn by {@link DialogHost}
 * (mounted once in App). They return promises: `if (!(await confirmDialog({...}))) return;`.
 */
export interface DialogRequest {
  title: string;
  message?: string;
  /** Confirm dialogs only: the confirm button's label. Without it there's just OK. */
  confirmLabel?: string;
  destructive?: boolean;
  resolve: (ok: boolean) => void;
}

type Listener = (current: DialogRequest | null) => void;

let queue: DialogRequest[] = [];
let listener: Listener | null = null;
const emit = () => listener?.(queue[0] ?? null);

const open = (req: Omit<DialogRequest, 'resolve'>) =>
  new Promise<boolean>((resolve) => {
    queue = [...queue, { ...req, resolve }];
    if (queue.length === 1) emit();
  });

/** "Are you sure?": resolves true when confirmed, false when cancelled. */
export const confirmDialog = (opts: { title: string; message?: string; confirmLabel: string; destructive?: boolean }) => open(opts);

/** A message with OK; resolves once dismissed. */
export const alertDialog = (title: string, message?: string) => open({ title, message }).then(() => undefined);

export const settleDialog = (ok: boolean) => {
  const [current, ...rest] = queue;
  queue = rest;
  emit();
  current?.resolve(ok);
};

export const subscribeDialogs = (fn: Listener) => {
  listener = fn;
  emit();
  return () => {
    if (listener === fn) listener = null;
  };
};
