import { Field, TextArea } from '../ui';
import styles from './ListDescription.module.css';

/** A list's description under its page header. Nothing when it has none. */
export const ListDescription = ({ description }: { description?: string }) =>
  description?.trim() ? <p className={styles.description}>{description.trim()}</p> : null;

/** A list's optional description, shown under the header on its page. Every list form uses this. */
export const DescriptionField = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <Field label="Description">
    {(c) => <TextArea {...c} rows={2} maxLength={1000} placeholder="Optional. Shows on the list’s page." value={value} onChange={(e) => onChange(e.target.value)} />}
  </Field>
);
