import React from 'react';
import { SegmentedControl } from '@indy-kitty/ui-primitives';
import type { CaptureKind } from '@indy-kitty/shared';
import { useNoteForm } from './NoteFormContext';

/** Task | Note at the top of Home's "Add" sheet. */
export const CaptureKindToggle: React.FC = () => {
  const { form, dispatch } = useNoteForm();
  return (
    <SegmentedControl<CaptureKind>
      options={[
        { label: 'Task', value: 'task' },
        { label: 'Note', value: 'note' },
      ]}
      value={form.kind}
      onChange={(value) => dispatch({ type: 'kind', value })}
    />
  );
};
