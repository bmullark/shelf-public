import { cx } from '../ui';
import styles from './Circle.module.css';

/** A thin progress bar, 0–1; green once complete. */
export const CircleBar = ({ ratio, complete, label }: { ratio: number; complete?: boolean; label: string }) => (
  <span className={styles.bar} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(ratio * 100)}>
    <span className={cx(styles.barFill, complete && styles.barDone)} style={{ width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%` }} />
  </span>
);
