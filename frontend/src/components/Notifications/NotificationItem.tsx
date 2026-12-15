import { Bell, Calendar, CheckSquare, Dumbbell, UserPlus, Users, type LucideIcon } from 'lucide-react';
import { formatNotificationTime, type AppNotification, type PendingNotificationActions } from '@indy-kitty/shared';
import { Button, cx } from '../ui';
import styles from './Notifications.module.css';

const ICONS: Partial<Record<AppNotification['type'], LucideIcon>> = {
  task_assigned: CheckSquare,
  task_assignment_declined: CheckSquare,
  task_completed: CheckSquare,
  task_status_changed: CheckSquare,
  daily_plan_reminder: Calendar,
  weekly_plan_reminder: Calendar,
  weekend_plan_reminder: Calendar,
  group_invitation: UserPlus,
  contact_invitation: UserPlus,
  trainer_invitation: UserPlus,
  group_added: Users,
  list_shared: Users,
  programme_assigned: Dumbbell,
};

interface NotificationItemProps {
  notification: AppNotification;
  actions: PendingNotificationActions | null;
  onOpen: () => void;
}

export const NotificationItem = ({ notification, actions, onOpen }: NotificationItemProps) => {
  const Icon = ICONS[notification.type] ?? Bell;
  return (
    <li className={cx(styles.item, !notification.read && styles.unread)}>
      <button type="button" className={styles.itemBody} onClick={onOpen}>
        <span className={styles.itemIcon} aria-hidden>
          <Icon size={16} />
        </span>
        <span className={styles.itemText}>
          <span className={styles.itemTitle}>
            {!notification.read && <span className={styles.srOnly}>Unread: </span>}
            {notification.title}
          </span>
          <span className={styles.itemMessage}>{notification.message}</span>
          <span className={styles.itemTime}>{formatNotificationTime(notification.createdAt)}</span>
        </span>
      </button>
      {actions && (
        <div className={styles.itemActions}>
          <Button size="sm" variant="primary" loading={actions.isAccepting} disabled={actions.isDeclining} onClick={actions.onAccept}>
            Accept
          </Button>
          <Button size="sm" variant="secondary" loading={actions.isDeclining} disabled={actions.isAccepting} onClick={actions.onDecline}>
            Decline
          </Button>
        </div>
      )}
    </li>
  );
};
