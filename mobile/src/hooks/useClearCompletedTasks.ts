import { useCallback, useState } from 'react';
import { useArchiveTaskMutation, type Task } from '@indy-kitty/shared';

/**
 * Archive (soft-delete) every completed task in a list, keeping completion history.
 * Failures are exposed as `clearError` state rather than an OS Alert, because the
 * call is triggered from a confirm Modal and iOS drops Alerts raised while a Modal
 * is dismissing.
 */
export function useClearCompletedTasks(onCleared: () => void) {
  const [archiveTask] = useArchiveTaskMutation();
  const [clearingListId, setClearingListId] = useState<string | null>(null);
  const [clearError, setClearError] = useState<string | null>(null);

  const clearCompleted = useCallback(
    async (listId: string, tasks: Task[]) => {
      const done = tasks.filter((t) => t.state === 'done');
      if (done.length === 0) return;
      setClearingListId(listId);
      try {
        const results = await Promise.allSettled(done.map((t) => archiveTask({ id: t._id }).unwrap()));
        const failed = results.filter((r) => r.status === 'rejected').length;
        if (failed > 0) {
          setClearError(
            failed === done.length
              ? 'The completed items could not be cleared.'
              : `${failed} of ${done.length} completed items could not be cleared.`
          );
        }
      } finally {
        setClearingListId(null);
        onCleared();
      }
    },
    [archiveTask, onCleared]
  );

  const dismissClearError = useCallback(() => setClearError(null), []);

  return { clearCompleted, clearingListId, clearError, dismissClearError };
}
