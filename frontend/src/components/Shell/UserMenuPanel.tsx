import { useNavigate } from 'react-router-dom';
import { Archive, Bug, Dumbbell, LayoutTemplate, LogOut, Settings, Shield } from 'lucide-react';
import { useLogoutMutation } from '@indy-kitty/shared';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { logout, selectIsAdmin } from '../../features/auth/authSlice';
import { cx } from '../ui';
import { PersonaSwitcher } from './PersonaSwitcher';
import { SidebarLink } from './SidebarLink';
import { USER_MENU_NAV } from './navItems';
import styles from './Sidebar.module.css';

const ICONS: Record<string, JSX.Element> = {
  '/workouts': <Dumbbell size={15} />,
  '/template-bank': <LayoutTemplate size={15} />,
  '/archive': <Archive size={15} />,
  '/settings': <Settings size={15} />,
};

export const UserMenuPanel = ({ onReportBug }: { onReportBug: () => void }) => {
  const isAdmin = useAppSelector(selectIsAdmin);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [logoutApi] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // Log out locally even if the API call fails
    }
    dispatch(logout());
    navigate('/login');
  };

  return (
    <>
      <PersonaSwitcher />
      <nav className={styles.nestedList} aria-label="Account">
        {USER_MENU_NAV.map((l) => (
          <SidebarLink key={l.to} to={l.to} icon={ICONS[l.to]}>
            {l.label}
          </SidebarLink>
        ))}
        {isAdmin && (
          <SidebarLink to="/admin" icon={<Shield size={15} />}>
            Admin
          </SidebarLink>
        )}
      </nav>
      <div className={styles.menuDivider} />
      <button type="button" className={styles.link} onClick={onReportBug}>
        <span className={styles.icon}>
          <Bug size={15} />
        </span>
        <span className={styles.label}>Report a bug</span>
      </button>
      <button type="button" className={cx(styles.link, styles.logout)} onClick={handleLogout}>
        <span className={styles.icon}>
          <LogOut size={15} />
        </span>
        <span className={styles.label}>Log out</span>
      </button>
    </>
  );
};
