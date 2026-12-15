import { ChevronUp } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { cx } from '../ui';
import { UserAvatar } from '../UserAvatar';
import { UserMenuPanel } from './UserMenuPanel';
import { usePopover } from './usePopover';
import styles from './Sidebar.module.css';

/** Sidebar's bottom row: the user's avatar opens a menu of secondary pages and account actions. */
export const UserMenu = ({ onReportBug }: { onReportBug: () => void }) => {
  const user = useAppSelector((s) => s.auth.user);
  const { open, close, rootRef, triggerProps, panelId } = usePopover();

  const reportBug = () => {
    close();
    onReportBug();
  };

  return (
    <div ref={rootRef} className={styles.userMenu}>
      {open && (
        <div id={panelId} className={styles.userMenuPanel}>
          <UserMenuPanel onReportBug={reportBug} />
        </div>
      )}
      <button type="button" className={cx(styles.link, styles.userTrigger)} aria-label="Account menu" {...triggerProps}>
        <UserAvatar user={user} size="small" />
        <span className={styles.label}>{user?.name}</span>
        <span className={cx(styles.icon, styles.userChevron, open && styles.userChevronOpen)}>
          <ChevronUp size={14} />
        </span>
      </button>
    </div>
  );
};
