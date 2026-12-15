import React from 'react';
import { DescriptionField, FormSection, TextField } from '../form';
import { DeadlineFields } from './DeadlineFields';
import { EventNameFields } from './EventNameFields';
import { OneOffEventFields } from './OneOffEventFields';
import { EventScheduleFields } from './EventScheduleFields';
import { useEventForm } from './EventFormContext';

/** The fields for the chosen kind: one-off (name, list, start/end), deadline (name,
 *  list, due date and optional time) or recurring (name, list, location, notes, schedule). */
export const EventBasicsFields: React.FC = () => {
  const { kind, title, description, location, listId, lists, once, due, patch } = useEventForm();
  const named = (p: { name?: string; listId?: string }) => patch({ ...(p.name !== undefined && { title: p.name }), ...(p.listId !== undefined && { listId: p.listId }) });

  if (kind === 'once') {
    return (
      <OneOffEventFields
        value={{ name: title, description, listId, times: once }}
        lists={lists}
        onChange={(p) => {
          named(p);
          if (p.times) patch({ once: p.times });
          if (p.description !== undefined) patch({ description: p.description });
        }}
      />
    );
  }

  if (kind === 'deadline') {
    return (
      <FormSection>
        <EventNameFields
          name={title}
          listId={listId}
          lists={lists}
          placeholder="Tax return, Thesis hand-in, Visa application…"
          hint="It shows on that list’s page."
          onChange={named}
        />
        <DescriptionField value={description} onChange={(v) => patch({ description: v })} />
        <DeadlineFields value={due} onChange={(p) => patch({ due: { ...due, ...p } })} label="Date" hint="Counts down on Today and shows in the calendar." />
      </FormSection>
    );
  }

  return (
    <>
      <FormSection>
        <EventNameFields
          name={title}
          listId={listId}
          lists={lists}
          placeholder="Piano lesson, Physio, Deep work…"
          hint="Prep tasks you link to this event are filed on the same list."
          onChange={named}
        />
        <TextField label="Location" placeholder="Optional" value={location} onChangeText={(v) => patch({ location: v })} />
        <TextField label="Notes" placeholder="Optional" value={description} onChangeText={(v) => patch({ description: v })} multiline />
      </FormSection>
      <EventScheduleFields />
    </>
  );
};
