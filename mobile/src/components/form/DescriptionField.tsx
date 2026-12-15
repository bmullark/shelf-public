import React from 'react';
import { TextField } from './TextField';

/** A list's optional description, shown under the header on its page. Every list form uses this. */
export const DescriptionField: React.FC<{ value: string; onChange: (v: string) => void }> = ({ value, onChange }) => (
  <TextField label="Description" placeholder="Optional. Shows on the list’s page." value={value} onChangeText={onChange} multiline maxLength={1000} />
);
