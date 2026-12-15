import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Archive, Trash2 } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow, showDialog } from '@indy-kitty/ui-primitives';
import { useArchiveTaskMutation, useDeleteTaskMutation, type Task } from '@indy-kitty/shared';

interface Props {
  task: Task;
  visible: boolean;
  /** Only the owner may delete; anyone who can edit the task may archive it. */
  isOwner: boolean;
  onClose: () => void;
  /** After it's archived or deleted: leave the screen. */
  onGone: () => void;
}

/** A task's settings: archive it (restore from Archive) or delete it for good. Same choices as web. */
export const TaskSettingsSheet: React.FC<Props> = ({ task, visible, isOwner, onClose, onGone }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [archiveTask] = useArchiveTaskMutation();
  const [deleteTask] = useDeleteTaskMutation();

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
      onClose();
      onGone();
    } catch {
      showDialog('Error', failure);
    }
  };

  const confirmDelete = () =>
    showDialog(`Delete “${task.title}”?`, 'It’s removed for everyone, with its notes. This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => run(() => deleteTask(task._id).unwrap(), 'Could not delete the task') },
    ]);

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Task settings" bottomInset={insets.bottom}>
      <ListRow
        title="Archive"
        subtitle="Hide it; restore it from Archive. Its history is kept."
        leading={<Archive size={20} color={theme.roles.accentText} />}
        onPress={() => run(() => archiveTask({ id: task._id }).unwrap(), 'Could not archive the task')}
      />
      {isOwner && (
        <ListRow title="Delete" subtitle="Remove it for good" destructive leading={<Trash2 size={20} color={theme.roles.danger} />} onPress={confirmDelete} />
      )}
    </BottomSheet>
  );
};
