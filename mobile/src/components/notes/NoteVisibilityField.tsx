import React from 'react';
import { SegmentedControl } from '@indy-kitty/ui-primitives';
import { sharedNoteAudience, type NoteVisibility } from '@indy-kitty/shared';
import { useNoteForm } from './NoteFormContext';

/** Only me / everyone on the list (named, with a count), or "You and your coach" on a coach's programme. */
export const NoteVisibilityField: React.FC = () => {
  const { form, dispatch } = useNoteForm();
  return (
    <SegmentedControl<NoteVisibility>
      options={[
        { label: 'Only me', value: 'private' },
        { label: sharedNoteAudience(form.target.list), value: 'shared' },
      ]}
      value={form.visibility}
      onChange={(value) => dispatch({ type: 'visibility', value })}
    />
  );
};
