import React from 'react';
import type { List } from '@indy-kitty/shared';
import { TextField } from '../form';
import { BelongsToField } from './BelongsToField';

interface EventNameFieldsProps {
  name: string;
  listId: string;
  /** Omit to hide Belongs to (editing). */
  lists?: List[];
  placeholder: string;
  hint: string;
  onChange: (patch: { name?: string; listId?: string }) => void;
  autoFocus?: boolean;
}

/** Name and the list it's made inside: the top of every way to create an event. */
export const EventNameFields: React.FC<EventNameFieldsProps> = ({ name, listId, lists, placeholder, hint, onChange, autoFocus }) => (
  <>
    <TextField label="Name" required placeholder={placeholder} value={name} onChangeText={(v) => onChange({ name: v })} autoFocus={autoFocus} />
    {lists && <BelongsToField value={listId} onChange={(id) => onChange({ listId: id })} lists={lists} hint={hint} />}
  </>
);
