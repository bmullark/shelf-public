import type { AppNotification } from '@indy-kitty/shared';

const str = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** Where clicking a notification goes on web, or null when it has nowhere to go. */
export function notificationLink(notification: AppNotification): string | null {
  const data = notification.data ?? {};
  switch (notification.actionType) {
    case 'view_task':
    case 'accept_task_assignment': {
      const taskId = str(data.taskId);
      return taskId ? `/tasks/${taskId}` : null;
    }
    case 'view_list': {
      const listId = str(data.listId);
      return listId ? `/lists/${listId}` : null;
    }
    case 'create_plan':
      return notification.type === 'daily_plan_reminder' ? '/home' : '/week';
    default:
      return null;
  }
}
