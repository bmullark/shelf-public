import styles from './Fields.module.css';

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  optional?: boolean;
  multiline?: boolean;
  autoFocus?: boolean;
}

export const TextField = ({
  label,
  value,
  onChange,
  placeholder,
  optional,
  multiline,
  autoFocus,
}: TextFieldProps) => (
  <label className={styles.field}>
    <span className={styles.label}>
      {label}
      {optional && <span className={styles.optional}> (optional)</span>}
    </span>
    {multiline ? (
      <textarea
        className={styles.textarea}
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    ) : (
      <input
        className={styles.input}
        type="text"
        value={value}
        placeholder={placeholder}
        autoFocus={autoFocus}
        onChange={(e) => onChange(e.target.value)}
      />
    )}
  </label>
);
