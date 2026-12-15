import { ReactNode } from 'react';
import styles from './Surface.module.css';

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
}

export const StatTile = ({ label, value, hint }: StatTileProps) => (
  <div className={styles.stat}>
    <div className={styles.statLabel}>{label}</div>
    <div className={styles.statValue}>{value}</div>
    {hint && <div className={styles.statHint}>{hint}</div>}
  </div>
);

export const StatGrid = ({ children }: { children: ReactNode }) => (
  <div className={styles.statGrid}>{children}</div>
);
