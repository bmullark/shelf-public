import {
  useAcceptContactInvitationMutation,
  useAcceptGroupInvitationMutation,
  useAcceptListInvitationMutation,
  useAcceptTaskAssignmentMutation,
  useDeclineContactInvitationMutation,
  useDeclineGroupInvitationMutation,
  useDeclineListInvitationMutation,
  useDeclineTaskAssignmentMutation,
} from '../api';
import type { AppNotification, NotificationActionsUi, PendingNotificationActions } from '../types';

/** "Just now" / "5m ago" / "3h ago" / "2d ago", else a locale date. */
export function formatNotificationTime(date: string, now: Date = new Date()): string {
  const diffMins = Math.floor((now.getTime() - new Date(date).getTime()) / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(date).toLocaleDateString();
}

/**
 * Accept / decline handlers for notifications that still await a response. Each client
 * passes its own dialogs (`ui`); the requests and wording are the same on web and mobile.
 */
export function useNotificationActions(ui: NotificationActionsUi) {
  const [acceptTask, acceptTaskState] = useAcceptTaskAssignmentMutation();
  const [declineTask, declineTaskState] = useDeclineTaskAssignmentMutation();
  const [acceptList, acceptListState] = useAcceptListInvitationMutation();
  const [declineList, declineListState] = useDeclineListInvitationMutation();
  const [acceptGroup, acceptGroupState] = useAcceptGroupInvitationMutation();
  const [declineGroup, declineGroupState] = useDeclineGroupInvitationMutation();
  const [acceptContact, acceptContactState] = useAcceptContactInvitationMutation();
  const [declineContact, declineContactState] = useDeclineContactInvitationMutation();

  const run = async (action: () => Promise<unknown>, failure: string) => {
    try {
      await action();
    } catch {
      ui.onError(failure);
    }
  };
  const declineAfterConfirm = async (title: string, message: string, action: () => Promise<unknown>, failure: string) => {
    if (await ui.confirmDecline(title, message)) await run(action, failure);
  };

  return (notification: AppNotification): PendingNotificationActions | null => {
    if (notification.invitation?.status !== 'pending') return null;
    const id = notification._id;

    switch (notification.type) {
      case 'task_assigned': {
        const taskId = notification.data?.taskId as string | undefined;
        if (!taskId) return null;
        return {
          onAccept: () => run(() => acceptTask(taskId).unwrap(), 'Failed to accept assignment'),
          onDecline: () =>
            declineAfterConfirm('Decline assignment', 'Decline this task assignment?', () => declineTask(taskId).unwrap(), 'Failed to decline assignment'),
          isAccepting: acceptTaskState.isLoading,
          isDeclining: declineTaskState.isLoading,
        };
      }
      case 'list_shared':
        return {
          onAccept: () => run(() => acceptList(id).unwrap(), 'Failed to accept list invitation'),
          onDecline: () =>
            declineAfterConfirm('Decline', 'Decline this list invitation?', () => declineList(id).unwrap(), 'Failed to decline list invitation'),
          isAccepting: acceptListState.isLoading,
          isDeclining: declineListState.isLoading,
        };
      case 'group_invitation':
        return {
          onAccept: () => run(() => acceptGroup(id).unwrap(), 'Failed to accept invitation'),
          onDecline: () =>
            declineAfterConfirm('Decline invitation', 'Decline this invitation?', () => declineGroup(id).unwrap(), 'Failed to decline invitation'),
          isAccepting: acceptGroupState.isLoading,
          isDeclining: declineGroupState.isLoading,
        };
      case 'contact_invitation':
        return {
          onAccept: () => run(() => acceptContact(id).unwrap(), 'Failed to accept contact request'),
          onDecline: () =>
            declineAfterConfirm('Decline', 'They will not be notified.', () => declineContact(id).unwrap(), 'Failed to decline contact request'),
          isAccepting: acceptContactState.isLoading,
          isDeclining: declineContactState.isLoading,
        };
      default:
        return null;
    }
  };
}
