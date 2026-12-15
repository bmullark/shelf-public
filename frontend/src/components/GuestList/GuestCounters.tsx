import type { GuestSummary } from '@indy-kitty/shared';
import styles from './GuestList.module.css';

const pct = (n: number, total: number) => (total === 0 ? 0 : (n / total) * 100);

/** Yes / No / Unanswered / Total, with a bar showing the split. */
export const GuestCounters = ({ summary }: { summary: GuestSummary }) => (
  <div className={styles.counters}>
    <dl className={styles.tiles}>
      <div className={`${styles.tile} ${styles.tileYes}`}>
        <dt>Yes</dt>
        <dd>{summary.yes}</dd>
      </div>
      <div className={`${styles.tile} ${styles.tileNo}`}>
        <dt>No</dt>
        <dd>{summary.no}</dd>
      </div>
      <div className={`${styles.tile} ${styles.tilePending}`}>
        <dt>Unanswered</dt>
        <dd>{summary.pending}</dd>
      </div>
      <div className={styles.tile}>
        <dt>Total</dt>
        <dd>{summary.total}</dd>
      </div>
    </dl>
    <div className={styles.meter} aria-hidden="true">
      <span className={styles.meterYes} style={{ width: `${pct(summary.yes, summary.total)}%` }} />
      <span className={styles.meterNo} style={{ width: `${pct(summary.no, summary.total)}%` }} />
    </div>
    {(summary.dayAfter > 0 || summary.dietary > 0) && (
      <p className={styles.extras}>
        {[
          summary.dayAfter > 0 && `${summary.dayAfter} coming the day after`,
          summary.dietary > 0 && `${summary.dietary} with dietary needs`,
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
    )}
  </div>
);
