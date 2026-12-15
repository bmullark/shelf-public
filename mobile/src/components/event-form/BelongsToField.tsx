import React, { useState } from 'react';
import type { List } from '@indy-kitty/shared';
import { ListPickerModal } from '../ListPickerModal';
import { SelectField } from '../form';

interface BelongsToFieldProps {
  value: string;
  onChange: (listId: string) => void;
  lists: List[];
  label?: string;
  placeholder?: string;
  hint?: string;
}

/** Pick the list something is made inside (optional). */
export const BelongsToField: React.FC<BelongsToFieldProps> = ({
  value,
  onChange,
  lists,
  label = 'Belongs to',
  placeholder = 'A hobby, project or list (optional)',
  hint,
}) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SelectField label={label} value={lists.find((l) => l._id === value)?.name} placeholder={placeholder} hint={hint} onPress={() => setOpen(true)} />
      <ListPickerModal
        visible={open}
        title={label}
        lists={lists}
        selectedId={value}
        onSelect={(id) => {
          onChange(id);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </>
  );
};
