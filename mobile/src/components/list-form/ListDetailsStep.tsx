import React from 'react';
import { ChipGroup, DescriptionField, FormSection, TextField } from '../form';
import { orderedCategories } from '../../utils/listCategories';
import { useListForm } from './ListFormContext';
import { EventListDetails } from './EventListDetails';

// Event first: Home's "List or event" button lands here.
const TYPE_OPTIONS = orderedCategories()
  .sort((a, b) => Number(b.type === 'event') - Number(a.type === 'event'))
  .map((c) => ({ value: c.type, label: c.typeLabel }));

/** Page 1: what kind of list it is, its name and description. The next page is that type's own
 *  wizard (Event: the event form; Workout: session or programme), or Items for the rest.
 *  Editing an event keeps its one-page form. */
export const ListDetailsStep: React.FC = () => {
  const { name, description, type, isEditing, patch } = useListForm();
  if (isEditing && type === 'event') return <EventListDetails />;

  return (
    <>
      {!isEditing && <ChipGroup label="Type" required options={TYPE_OPTIONS} selected={type} onSelect={(v) => patch({ type: v })} />}
      <FormSection>
        <TextField
          label="Name"
          required
          value={name}
          onChangeText={(v) => patch({ name: v })}
          placeholder={type === 'event' ? 'Declan’s dinner, Moving day, Trip to Cork…' : 'e.g. Groceries, Guitar, Home chores'}
          autoFocus={!isEditing}
        />
        <DescriptionField value={description} onChange={(v) => patch({ description: v })} />
      </FormSection>
    </>
  );
};
