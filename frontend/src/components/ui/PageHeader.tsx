import { ReactNode } from 'react';
import styles from './Surface.module.css';

interface PageHeaderProps {
  title: ReactNode;
  eyebrow?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}

export const PageHeader = ({ title, eyebrow, subtitle, actions }: PageHeaderProps) => (
  <header className={styles.pageHeader}>
    <div>
      {eyebrow && <p className={styles.eyebrow}>{eyebrow}</p>}
      <h1 className={styles.pageTitle}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </div>
    {actions && <div className={styles.actions}>{actions}</div>}
  </header>
);
