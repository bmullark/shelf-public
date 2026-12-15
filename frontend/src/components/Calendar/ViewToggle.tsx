import { Chip } from '../ui';
import styles from './MonthCard.module.css';

export type CalendarSpan = 'week' | 'month';

/** Week | Month switch for a calendar card. */
export const ViewToggle = ({ value, onChange }: { value: CalendarSpan; onChange: (v: CalendarSpan) => void }) => (
  <div className={styles.nav} role="group" aria-label="Calendar view">
    <Chip selected={value === 'week'} onClick={() => onChange('week')}>
      Week
    </Chip>
    <Chip selected={value === 'month'} onClick={() => onChange('month')}>
      Month
    </Chip>
  </div>
);
