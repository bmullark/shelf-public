import React from 'react';
import type { EventTimesDraft, List } from '@indy-kitty/shared';
import { DescriptionField, FormSection } from '../form';
import { EventNameFields } from './EventNameFields';
import { EventTimesFields } from './EventTimesFields';

export interface OneOffEventDraft {
  name: string;
  description: string;
  listId: string;
  times: EventTimesDraft;
}

interface OneOffEventFieldsProps {
  value: OneOffEventDraft;
  /** Omit to hide Belongs to (editing an event). */
  lists?: List[];
  onChange: (patch: Partial<OneOffEventDraft>) => void;
  autoFocus?: boolean;
}

/** A one-off event's name, list, description and start/end. The event form and the new-list form
 *  (type Event) both render this, so a change here shows up in both. */
export const OneOffEventFields: React.FC<OneOffEventFieldsProps> = ({ value, lists, onChange, autoFocus }) => (
  <FormSection>
    <EventNameFields
      name={value.name}
      listId={value.listId}
      lists={lists}
      placeholder="Declan’s dinner, Moving day, Trip to Cork…"
      hint="The event shows on that list’s page."
      onChange={onChange}
      autoFocus={autoFocus}
    />
    <DescriptionField value={value.description} onChange={(description) => onChange({ description })} />
    <EventTimesFields value={value.times} onChange={(p) => onChange({ times: { ...value.times, ...p } })} />
  </FormSection>
);
