import { Link } from 'react-router-dom';
import { subListProgressLabel, type SubListSummary } from '@indy-kitty/shared';
import styles from './SubListLink.module.css';

/** "Wedding website · 3/7 ›": the list a task opens. */
export const SubListLink = ({ subList }: { subList: SubListSummary }) => (
  <Link to={`/lists/${subList._id}`} className={styles.chip} aria-label={`Open ${subList.name}, ${subListProgressLabel(subList)}`}>
    <span className={styles.name}>{subList.name}</span>
    <span>· {subListProgressLabel(subList)} ›</span>
  </Link>
);
