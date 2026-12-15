import { Link } from 'react-router-dom';
import { CalendarDays, CalendarRange, Dumbbell, HeartHandshake, LayoutDashboard, ListChecks, Search, Sun, Users } from 'lucide-react';
import { isCoachClientCopy, topLevelLists, useGetGroupsQuery, useGetListsQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import { selectIsCoach } from '../../features/auth/authSlice';
import { cx } from '../ui';
import { NotificationBell } from '../Notifications';
import { ListCategories } from './ListCategories';
import { SidebarGroups } from './SidebarGroups';
import { UserMenu } from './UserMenu';
import { SidebarLink, SidebarSection } from './SidebarLink';
import { COACHING_NAV, PRIMARY_NAV } from './navItems';
import styles from './Sidebar.module.css';

const PRIMARY_ICONS: Record<string, JSX.Element> = {
  '/overview': <LayoutDashboard size={16} />,
  '/home': <Sun size={16} />,
  '/week': <CalendarRange size={16} />,
  '/calendar': <CalendarDays size={16} />,
  '/tasks': <ListChecks size={16} />,
  '/circle': <HeartHandshake size={16} />,
};

const COACHING_ICONS: Record<string, JSX.Element> = {
  '/clients': <Users size={16} />,
  '/programmes': <Dumbbell size={16} />,
  '/exercises': <ListChecks size={16} />,
};

interface SidebarProps {
  open: boolean;
  onOpenPalette: () => void;
  onReportBug: () => void;
}

const isMac = typeof navigator !== 'undefined' && /Mac/i.test(navigator.platform);

export const Sidebar = ({ open, onOpenPalette, onReportBug }: SidebarProps) => {
  const isCoach = useAppSelector(selectIsCoach);
  const { data: listData } = useGetListsQuery();
  const { data: groupData } = useGetGroupsQuery();
  const userId = useAppSelector((s) => s.auth.user?._id);
  const lists = topLevelLists(listData?.lists ?? []).filter((l) => !isCoachClientCopy(l, userId));

  return (
    <aside className={cx(styles.sidebar, open && styles.sidebarOpen)} aria-label="Main navigation">
      <div className={styles.brand}>
        <Link to="/" className={styles.logo}>
          Shelf
        </Link>
        <NotificationBell />
      </div>
      <button type="button" className={styles.search} onClick={onOpenPalette}>
        <Search size={14} />
        <span className={styles.label}>Jump to…</span>
        <kbd className={styles.kbd}>{isMac ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <div className={styles.scroll}>
        <nav className={styles.section}>
          {PRIMARY_NAV.map((item) => (
            <SidebarLink key={item.to} to={item.to} icon={PRIMARY_ICONS[item.to]}>
              {item.label}
            </SidebarLink>
          ))}
        </nav>

        {isCoach && (
          <SidebarSection title="Coaching">
            {COACHING_NAV.map((item) => (
              <SidebarLink key={item.to} to={item.to} icon={COACHING_ICONS[item.to]}>
                {item.label}
              </SidebarLink>
            ))}
          </SidebarSection>
        )}

        <ListCategories lists={lists} />
        <SidebarGroups groups={groupData?.groups ?? []} lists={lists} />
      </div>

      <UserMenu onReportBug={onReportBug} />
    </aside>
  );
};
