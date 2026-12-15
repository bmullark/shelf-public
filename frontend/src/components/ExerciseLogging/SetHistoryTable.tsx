import { useSelector } from 'react-redux';
import { formatWeight } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { cx } from '../ui';
import styles from './SetHistoryTable.module.css';

export interface SetHistoryRow {
  setNumber: number;
  /** Kilograms, as stored. */
  weight?: number;
  reps?: number;
  rpe?: number;
}

interface SetHistoryTableProps {
  title: string;
  rows: SetHistoryRow[];
  /** The set being logged now; its row is highlighted so the same set can be compared. */
  highlightSet?: number;
  /** Adds an Edit button per row (this session's sets). */
  onEdit?: (setNumber: number) => void;
}

/** A compact Set / Weight / Reps / RPE table, as on mobile. Renders nothing without rows. */
export const SetHistoryTable = ({ title, rows, highlightSet, onEdit }: SetHistoryTableProps) => {
  const user = useSelector((s: RootState) => s.auth.user);
  if (rows.length === 0) return null;

  return (
    <section className={styles.card} aria-label={title}>
      <h4 className={styles.title}>{title}</h4>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Set</th>
            <th>Weight</th>
            <th>Reps</th>
            <th>RPE</th>
            {onEdit && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.setNumber} className={cx(r.setNumber === highlightSet && styles.active)} aria-current={r.setNumber === highlightSet || undefined}>
              <td>{r.setNumber}</td>
              <td>{r.weight ? formatWeight(r.weight, user) : '–'}</td>
              <td>{r.reps ?? '–'}</td>
              <td>{r.rpe ?? '–'}</td>
              {onEdit && (
                <td>
                  <button type="button" className={styles.edit} onClick={() => onEdit(r.setNumber)}>
                    Edit
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};
