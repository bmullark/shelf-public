import styles from './SubLists.module.css';

/** A thin bar showing how much of a list is done. */
export const ListProgressBar = ({ done, total }: { done: number; total: number }) => (
  <span className={styles.bar} role="progressbar" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
    <span className={styles.barFill} style={{ width: `${total === 0 ? 0 : Math.round((done / total) * 100)}%` }} />
  </span>
);
