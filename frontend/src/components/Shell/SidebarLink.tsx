import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { cx } from '../ui';
import styles from './Sidebar.module.css';

interface SidebarLinkProps {
  to: string;
  icon?: ReactNode;
  children: ReactNode;
  trailing?: ReactNode;
  end?: boolean;
  nested?: boolean;
}

export const SidebarLink = ({ to, icon, children, trailing, end, nested }: SidebarLinkProps) => (
  <NavLink to={to} end={end} className={({ isActive }) => cx(styles.link, nested && styles.nested, isActive && styles.active)}>
    {icon && <span className={styles.icon}>{icon}</span>}
    <span className={styles.label}>{children}</span>
    {trailing !== undefined && <span className={styles.trailing}>{trailing}</span>}
  </NavLink>
);

interface SidebarSectionProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}

export const SidebarSection = ({ title, children, action }: SidebarSectionProps) => (
  <section className={styles.section}>
    <div className={styles.sectionHeader}>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {action}
    </div>
    {children}
  </section>
);
