import { guestFilterOptions, type GuestFilter, type GuestSummary } from '@indy-kitty/shared';
import styles from './GuestList.module.css';

interface GuestFilterChipsProps {
  summary: GuestSummary;
  value: GuestFilter;
  onChange: (filter: GuestFilter) => void;
}

export const GuestFilterChips = ({ summary, value, onChange }: GuestFilterChipsProps) => (
  <div className={styles.filters} role="group" aria-label="Show guests">
    {guestFilterOptions(summary).map((option) => (
      <button
        key={option.value}
        type="button"
        className={`${styles.filter} ${value === option.value ? styles.filterActive : ''}`}
        aria-pressed={value === option.value}
        onClick={() => onChange(option.value)}
      >
        {option.label} <span className={styles.filterCount}>{option.count}</span>
      </button>
    ))}
  </div>
);
