import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAppSelector } from '../../app/hooks';
import { selectIsCoach } from '../../features/auth/authSlice';
import { useSyncProfile } from '../../hooks/useSyncProfile';
import { BugReportModal } from '../BugReport';
import { CommandPalette } from './CommandPalette';
import { ImpersonationBanner } from './ImpersonationBanner';
import { ShortcutsHelp } from './ShortcutsHelp';
import { Sidebar } from './Sidebar';
import { useShortcuts } from './useShortcuts';
import { COACHING_NAV, USER_MENU_NAV, GROUPS_NAV, LISTS_NAV, PRIMARY_NAV, jumpTargets } from './navItems';
import styles from './AppShell.module.css';

const PublicHeader = () => (
  <header className={styles.publicHeader}>
    <Link to="/" className={styles.logo}>
      Shelf
    </Link>
    <nav className={styles.publicNav}>
      <Link to="/login">Log in</Link>
      <Link to="/signup">Sign up</Link>
    </nav>
  </header>
);

/** Signed-in layout: sidebar (drawer on narrow screens), ⌘K palette, jump keys. */
const SignedInShell = () => {
  const isCoach = useAppSelector(selectIsCoach);
  const location = useLocation();
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const [help, setHelp] = useState(false);
  const [bugReport, setBugReport] = useState(false);
  const items = useMemo(() => [...PRIMARY_NAV, LISTS_NAV, GROUPS_NAV, ...(isCoach ? COACHING_NAV : []), ...USER_MENU_NAV], [isCoach]);
  const targets = useMemo(() => jumpTargets(items), [items]);

  const openPalette = useCallback(() => setPalette(true), []);
  const openHelp = useCallback(() => setHelp(true), []);

  useEffect(() => setDrawer(false), [location.pathname]);
  useShortcuts({ targets, onPalette: openPalette, onHelp: openHelp });

  return (
    <div className={styles.shell}>
      <Sidebar open={drawer} onOpenPalette={openPalette} onReportBug={() => setBugReport(true)} />
      {drawer && <div className={styles.overlay} onClick={() => setDrawer(false)} aria-hidden />}
      <div className={styles.content}>
        <header className={styles.topBar}>
          <button type="button" className={styles.menuButton} onClick={() => setDrawer(true)} aria-label="Open menu">
            <Menu size={20} />
          </button>
          <Link to="/" className={styles.logo}>
            Shelf
          </Link>
        </header>
        <ImpersonationBanner />
        <main className={styles.main}>
          <Outlet />
        </main>
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <ShortcutsHelp open={help} onClose={() => setHelp(false)} items={items} />
      {bugReport && <BugReportModal onClose={() => setBugReport(false)} />}
    </div>
  );
};

export const AppShell = () => {
  const isAuthenticated = useAppSelector((s) => s.auth.isAuthenticated);
  useSyncProfile();
  if (isAuthenticated) return <SignedInShell />;
  return (
    <div className={styles.publicShell}>
      <PublicHeader />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  );
};

export default AppShell;
