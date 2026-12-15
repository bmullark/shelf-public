import styles from './Fields.module.css';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  fallback?: number;
}

/** Numeric input that always reports a valid number (never NaN). */
export const NumberField = ({
  label,
  value,
  onChange,
  min = 0,
  fallback = 0,
}: NumberFieldProps) => (
  <label className={styles.field}>
    <span className={styles.label}>{label}</span>
    <input
      className={styles.input}
      type="number"
      inputMode="numeric"
      min={min}
      value={value}
      onChange={(e) => {
        const next = parseInt(e.target.value, 10);
        onChange(Number.isNaN(next) ? fallback : next);
      }}
    />
  </label>
);
