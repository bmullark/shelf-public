import { useState } from 'react';
import { ChipGroup, uiStyles as ui } from '../../ui';
import styles from './ExerciseBank.module.css';

interface MultiChipSelectProps {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
}

/**
 * Multi-select over existing values (so "tricep" vs "triceps" duplicates don't
 * fragment the filters), with a deliberate "add new" input when nothing fits.
 */
export const MultiChipSelect = ({ label, options, value, onChange }: MultiChipSelectProps) => {
  const [draft, setDraft] = useState('');
  const all = Array.from(new Set([...options, ...value]));
  const toggle = (option: string) =>
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  const addDraft = () => {
    const next = draft.trim().toLowerCase();
    if (next && !value.includes(next)) onChange([...value, next]);
    setDraft('');
  };

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{label}</legend>
      <ChipGroup label={label} options={all.map((o) => ({ value: o, label: o }))} value={value} onChange={toggle} />
      <div className={styles.addRow}>
        <input
          className={ui.search}
          value={draft}
          placeholder="Add new…"
          aria-label={`Add new ${label.toLowerCase()}`}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addDraft();
            }
          }}
        />
        <button type="button" className={ui.linkButton} onClick={addDraft} disabled={!draft.trim()}>
          Add
        </button>
      </div>
    </fieldset>
  );
};
