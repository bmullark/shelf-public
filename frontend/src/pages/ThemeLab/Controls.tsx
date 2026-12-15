import { ReactNode } from 'react';
import { asHex } from './colour';
import styles from './ThemeLab.module.css';

export const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <fieldset className={styles.group}>
    <legend className={styles.groupTitle}>{title}</legend>
    {children}
  </fieldset>
);

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}

export const Slider = ({ label, value, min, max, step = 1, unit = 'px', onChange }: SliderProps) => (
  <label className={styles.row}>
    <span className={styles.rowLabel}>{label}</span>
    <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    <span className={styles.rowValue}>
      {value}
      {unit}
    </span>
  </label>
);

export const ColourInput = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className={styles.row}>
    <span className={styles.rowLabel}>{label}</span>
    <input type="color" value={asHex(value)} onChange={(e) => onChange(e.target.value)} />
    <span className={styles.rowValue}>{value.length > 9 ? 'rgba' : value}</span>
  </label>
);

interface PickProps<T extends string | number> {
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (v: T) => void;
}

export function Pick<T extends string | number>({ label, value, options, onChange }: PickProps<T>) {
  return (
    <label className={styles.row}>
      <span className={styles.rowLabel}>{label}</span>
      <select
        className={styles.select}
        value={String(value)}
        onChange={(e) => {
          const hit = options.find((o) => String(o.value) === e.target.value);
          if (hit) onChange(hit.value);
        }}
      >
        {options.map((o) => (
          <option key={String(o.value)} value={String(o.value)}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
