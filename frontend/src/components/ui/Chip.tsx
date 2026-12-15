import { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import styles from './Chip.module.css';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** A toggleable pill. Same name and role as the mobile `Chip`. */
export const Chip = ({ selected, className, children, ...rest }: ChipProps) => (
  <button
    type="button"
    aria-pressed={selected}
    className={cx(styles.chip, selected && styles.selected, className)}
    {...rest}
  >
    {children}
  </button>
);

interface ChipOption<T extends string> {
  value: T;
  label: ReactNode;
}

interface ChipGroupProps<T extends string> {
  /** Accessible name for the group */
  label: string;
  options: ReadonlyArray<ChipOption<T>>;
  value: T | T[] | null;
  onChange: (value: T) => void;
}

/** A row of chips. Pass an array `value` for multi-select. */
export function ChipGroup<T extends string>({ label, options, value, onChange }: ChipGroupProps<T>) {
  const isOn = (v: T) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {options.map((o) => (
        <Chip key={o.value} selected={isOn(o.value)} onClick={() => onChange(o.value)}>
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

interface FilterChipsProps {
  options: string[];
  value: string | null;
  onChange: (value: string | null) => void;
  allLabel?: string;
  label: string;
  showAll?: boolean;
}

/** Single-select filter row; `null` is the "All" option. */
export const FilterChips = ({ options, value, onChange, allLabel = 'All', label, showAll = true }: FilterChipsProps) => (
  <div className={styles.chips} role="group" aria-label={label}>
    {(showAll ? [null, ...options] : options).map((option) => (
      <Chip key={option ?? '__all'} selected={value === option} onClick={() => onChange(option)}>
        <span style={{ textTransform: 'capitalize' }}>{option ?? allLabel}</span>
      </Chip>
    ))}
  </div>
);

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export const Badge = ({ tone = 'neutral', children, className }: BadgeProps) => (
  <span className={cx(styles.badge, styles[tone], className)}>{children}</span>
);
