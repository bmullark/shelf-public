import { FormEvent, useState } from 'react';
import { Plus } from 'lucide-react';
import styles from './SubLists.module.css';

interface InlineAddRowProps {
  placeholder: string;
  /** Resolves when added (the field clears, ready for the next one); rejects to keep the text. */
  onAdd: (title: string) => Promise<void>;
}

/** "+ Add to Website" as the last row of a card: type and press Enter. */
export const InlineAddRow = ({ placeholder, onAdd }: InlineAddRowProps) => {
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      await onAdd(trimmed);
      setTitle('');
    } catch {
      // Not added: keep the text so it can be retried.
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.addRow} onSubmit={submit}>
      <button type="submit" className={styles.link} aria-label={placeholder} disabled={!title.trim()}>
        <Plus size={16} aria-hidden />
      </button>
      <input
        className={styles.addInput}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={placeholder}
        aria-label={`New item: ${placeholder}`}
        disabled={saving}
      />
    </form>
  );
};
