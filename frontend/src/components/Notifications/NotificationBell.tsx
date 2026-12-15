import { Bell } from 'lucide-react';
import { useGetUnreadNotificationCountQuery } from '@indy-kitty/shared';
import { usePopover } from '../Shell/usePopover';
import { NotificationPanel } from './NotificationPanel';
import styles from './Notifications.module.css';

const POLL_MS = 60_000;

/** Bell with an unread count; opens the notifications panel. */
export const NotificationBell = () => {
  const { data } = useGetUnreadNotificationCountQuery(undefined, { pollingInterval: POLL_MS });
  const { open, close, rootRef, triggerProps, panelId } = usePopover();
  const count = data?.count ?? 0;
  const label = count ? `Notifications, ${count} unread` : 'Notifications';

  return (
    <div ref={rootRef} className={styles.root}>
      <button type="button" className={styles.bell} aria-label={label} title={label} {...triggerProps}>
        <Bell size={16} />
        {count > 0 && <span className={styles.count} aria-hidden>{count > 99 ? '99+' : count}</span>}
      </button>
      {open && (
        <div id={panelId} className={styles.panel} role="region" aria-label="Notifications">
          <NotificationPanel onClose={close} />
        </div>
      )}
    </div>
  );
};
