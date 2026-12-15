import { useState } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useCreateTaskMutation, useUpdateTaskMutation, type Task } from '@indy-kitty/shared';

type PinnedListRef = { _id: string; name: string };

/** Toggle tasks on pinned lists and quick-add items to a pinned list. */
export function usePinnedListActions(onChanged: () => void) {
  const [updateTask] = useUpdateTaskMutation();
  const [createTask, { isLoading: isCreatingTask }] = useCreateTaskMutation();
  const [updatingListTasks, setUpdatingListTasks] = useState<Set<string>>(new Set());
  const [addTarget, setAddTarget] = useState<PinnedListRef | null>(null);
  const [newItemTitle, setNewItemTitle] = useState('');

  const toggleTask = async (task: Task) => {
    if (updatingListTasks.has(task._id)) return;
    setUpdatingListTasks((prev) => new Set(prev).add(task._id));
    try {
      await updateTask({ id: task._id, data: { state: task.state === 'done' ? 'todo' : 'done' } }).unwrap();
      onChanged();
    } catch (error) {
      console.error('Failed to update task state:', error);
    } finally {
      setUpdatingListTasks((prev) => {
        const next = new Set(prev);
        next.delete(task._id);
        return next;
      });
    }
  };

  const openAddItem = (list: PinnedListRef) => {
    setAddTarget(list);
    setNewItemTitle('');
  };

  const submitAddItem = async () => {
    if (!newItemTitle.trim() || !addTarget) return;
    try {
      await createTask({ title: newItemTitle.trim(), list: addTarget._id, state: 'todo' }).unwrap();
      setAddTarget(null);
      setNewItemTitle('');
      onChanged();
      showDialog('Success', 'Item added to list');
    } catch (error) {
      console.error('Failed to add item to list:', error);
      showDialog('Error', 'Failed to add item to list');
    }
  };

  return {
    updatingListTasks,
    toggleTask,
    addTarget,
    newItemTitle,
    setNewItemTitle,
    isCreatingTask,
    openAddItem,
    closeAddItem: () => setAddTarget(null),
    submitAddItem,
  };
}
