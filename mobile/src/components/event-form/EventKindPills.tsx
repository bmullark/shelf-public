import React from 'react';
import type { EventKind } from '@indy-kitty/shared';
import { ChipGroup } from '../form';
import { useEventForm } from './EventFormContext';

const KINDS: { value: EventKind; label: string }[] = [
  { value: 'once', label: 'One-off' },
  { value: 'recurring', label: 'Recurring' },
  { value: 'deadline', label: 'Deadline' },
];

/** One-off (a dinner), recurring (a weekly lesson) or a deadline (a hand-in). New
 *  events only; inside an event there's no recurring. */
export const EventKindPills: React.FC = () => {
  const { kind, isEdit, canRecur, patch } = useEventForm();
  if (isEdit) return null;
  const options = KINDS.filter((k) => k.value !== 'recurring' || canRecur);
  return <ChipGroup label="Type" options={options} selected={kind} onSelect={(k) => patch({ kind: k })} />;
};
