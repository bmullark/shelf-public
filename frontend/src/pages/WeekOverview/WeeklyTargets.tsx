import { Link } from 'react-router-dom';
import { useGetListQuotaStatusQuery } from '@indy-kitty/shared';
import styles from './WeekOverview.module.css';

/** Progress on each list's weekly target ("Jiu jitsu 2/3"); click to open the list. */
export const WeeklyTargets = () => {
  const { data, isLoading } = useGetListQuotaStatusQuery();
  const items = data?.items ?? [];
  if (isLoading) return null;
  if (items.length === 0) {
    return <p className={styles.hint}>No weekly targets yet. Give a list a target (e.g. jiu jitsu 3× a week) from its settings.</p>;
  }

  return (
    <ul className={styles.rows}>
      {items.map(({ list, quota, completedThisWeek, remaining }) => {
        const met = remaining === 0;
        return (
          <li key={list._id}>
            <Link to={`/lists/${list._id}`} className={styles.target}>
              <span className={styles.targetRow}>
                <span className={styles.targetName}>{list.name}</span>
                <span className={met ? styles.targetMet : styles.targetCount}>
                  {completedThisWeek}/{quota}
                  {met ? ' ✓' : ''}
                </span>
              </span>
              <span className={styles.bar}>
                <span
                  className={met ? styles.barFillMet : styles.barFill}
                  style={{ width: `${Math.min(completedThisWeek / quota, 1) * 100}%` }}
                />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
