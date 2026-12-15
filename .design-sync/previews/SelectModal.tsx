import React from 'react';
import { SelectModal } from '@indy-kitty/ui-primitives';

// SelectModal is an overlay (a BottomSheet of choices) — it renders its own
// scrim and dark sheet, so it fills the card viewport (cardMode: single).
const repeatOptions = [
  { label: 'Daily', value: 'daily', subtitle: 'Every day' },
  { label: 'Weekly', value: 'weekly', subtitle: 'Every Monday' },
  { label: 'Bi-weekly', value: 'bi-weekly', subtitle: 'Every other week' },
  { label: 'Monthly', value: 'monthly', subtitle: 'On the 1st' },
];

export const SingleSelect = () => {
  const [selected, setSelected] = React.useState(['weekly']);
  return (
    <SelectModal
      visible
      title="Repeat"
      options={repeatOptions}
      selected={selected}
      onChange={setSelected}
      onClose={() => {}}
    />
  );
};

export const MultiSelect = () => {
  const [selected, setSelected] = React.useState(['daily', 'monthly']);
  return (
    <SelectModal
      visible
      multiple
      title="Remind me"
      options={repeatOptions}
      selected={selected}
      onChange={setSelected}
      onClose={() => {}}
    />
  );
};
