import React from 'react';
import { FormSection, TextField } from '../form';
import { useTaskForm } from './TaskFormContext';
import { FocusTypeChip } from './FocusTypeChip';

/** First wizard step: title + description. Actions live in the screen's footer.
 *  Reads all state from {@link useTaskForm} — no props. */
export const TaskBasicsStep: React.FC = () => {
  const { title, description, isEdit, patch } = useTaskForm();

  return (
    <FormSection title="Task">
      <TextField label="Title" required value={title} onChangeText={(v) => patch({ title: v })} placeholder="What needs doing?" autoFocus />
      <TextField
        label="Description"
        value={description}
        onChangeText={(v) => patch({ description: v })}
        placeholder="Add more details (optional)"
        multiline
      />
      {!isEdit && <FocusTypeChip />}
    </FormSection>
  );
};
