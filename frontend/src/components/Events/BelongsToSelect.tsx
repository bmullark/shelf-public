import type { List } from '@indy-kitty/shared';
import { Field, Select } from '../ui';

interface BelongsToSelectProps {
  value: string;
  onChange: (listId: string) => void;
  lists: List[];
  label?: string;
  noneLabel?: string;
  hint?: string;
}

/** Pick the list something is made inside (optional). */
export const BelongsToSelect = ({ value, onChange, lists, label = 'Belongs to', noneLabel = 'No list', hint }: BelongsToSelectProps) => (
  <Field label={label} hint={hint}>
    {(c) => (
      <Select {...c} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{noneLabel}</option>
        {lists.map((l) => (
          <option key={l._id} value={l._id}>
            {l.name} ({l.type})
          </option>
        ))}
      </Select>
    )}
  </Field>
);
