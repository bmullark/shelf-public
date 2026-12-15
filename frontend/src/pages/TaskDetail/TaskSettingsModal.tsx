import { useState } from 'react';
import { useArchiveTaskMutation, useDeleteTaskMutation, type Task } from '@indy-kitty/shared';
import { Button, confirmDialog, Modal } from '../../components/ui';
import styles from './Tasks.module.css';

interface Props {
  task: Task;
  /** Only the owner may delete; anyone who can edit the task may archive it. */
  isOwner: boolean;
  onClose: () => void;
  /** After it's archived or deleted: leave the page. */
  onGone: () => void;
}

/** A task's settings: archive it (restore from Archive) or delete it for good. */
export const TaskSettingsModal = ({ task, isOwner, onClose, onGone }: Props) => {
  const [archiveTask, { isLoading: archiving }] = useArchiveTaskMutation();
  const [deleteTask, { isLoading: deleting }] = useDeleteTaskMutation();
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      onClose();
      onGone();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Something went wrong. Please try again.');
    }
  };

  const remove = async () => {
    const ok = await confirmDialog({ title: `Delete “${task.title}”?`, message: 'It’s removed for everyone, with its notes. This can’t be undone.', confirmLabel: 'Delete', destructive: true });
    if (ok) run(() => deleteTask(task._id).unwrap());
  };

  return (
    <Modal open onClose={onClose} title="Task settings" size="sm">
      <div className={styles.settings}>
        <div>
          <Button variant="secondary" loading={archiving} onClick={() => run(() => archiveTask({ id: task._id }).unwrap())}>
            Archive
          </Button>
          <p className={styles.settingsHint}>Hides it from its list and your tasks. Restore it from Archive; its history is kept.</p>
        </div>
        {isOwner && (
          <div>
            <Button variant="danger" loading={deleting} onClick={remove}>
              Delete
            </Button>
            <p className={styles.settingsHint}>Removes it for good.</p>
          </div>
        )}
        {error && <p className={styles.formError}>{error}</p>}
      </div>
    </Modal>
  );
};
