import { useNavigate } from 'react-router-dom';
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsAsReadMutation,
  useMarkNotificationAsReadMutation,
  useNotificationActions,
  type AppNotification,
  type NotificationActionsUi,
} from '@indy-kitty/shared';
import { Button, LoadingState, alertDialog, confirmDialog } from '../ui';
import { NotificationItem } from './NotificationItem';
import { notificationLink } from './notificationLink';
import styles from './Notifications.module.css';

const WEB_UI: NotificationActionsUi = {
  confirmDecline: (title, message) => confirmDialog({ title, message, confirmLabel: 'Decline', destructive: true }),
  onError: (message) => alertDialog('Something went wrong', message),
};

/** The latest notifications: open one to go to what it's about; respond to invitations in place. */
export const NotificationPanel = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetNotificationsQuery({ limit: 30 });
  const [markRead] = useMarkNotificationAsReadMutation();
  const [markAllRead, { isLoading: markingAll }] = useMarkAllNotificationsAsReadMutation();
  const actionsFor = useNotificationActions(WEB_UI);
  const notifications = data?.notifications ?? [];

  const open = (n: AppNotification) => {
    if (!n.read) markRead(n._id).unwrap().catch(() => undefined);
    const to = notificationLink(n);
    if (to) {
      onClose();
      navigate(to);
    }
  };

  return (
    <>
      <header className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Notifications</h2>
        {(data?.unreadCount ?? 0) > 0 && (
          <Button size="sm" variant="ghost" loading={markingAll} onClick={() => markAllRead().unwrap().catch(() => undefined)}>
            Mark all read
          </Button>
        )}
      </header>
      {isLoading ? (
        <LoadingState />
      ) : notifications.length === 0 ? (
        <p className={styles.empty}>You’re all caught up.</p>
      ) : (
        <ul className={styles.list}>
          {notifications.map((n) => (
            <NotificationItem key={n._id} notification={n} actions={actionsFor(n)} onOpen={() => open(n)} />
          ))}
        </ul>
      )}
    </>
  );
};
