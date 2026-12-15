import { StickyNote } from 'lucide-react';
import styles from './Notes.module.css';

/** Small "has notes" marker on an item row. */
export const NoteMarker = ({ count }: { count: number }) =>
  count > 0 ? (
    <span className={styles.marker} aria-label={count === 1 ? '1 note' : `${count} notes`}>
      <StickyNote size={12} aria-hidden /> {count}
    </span>
  ) : null;
