import type { EventKind } from '@indy-kitty/shared';
import { ChipGroup } from '../../components/ui';
import { useEventForm } from './EventFormContext';

const KINDS: { value: EventKind; label: string }[] = [
  { value: 'once', label: 'One-off' },
  { value: 'recurring', label: 'Recurring' },
  { value: 'deadline', label: 'Deadline' },
];

/** One-off (a dinner), recurring (a weekly lesson) or a deadline (a hand-in). New
 *  events only; inside an event there's no recurring. */
export const EventKindChoice = () => {
  const { kind, isEdit, canRecur, patch } = useEventForm();
  if (isEdit) return null;
  const options = KINDS.filter((k) => k.value !== 'recurring' || canRecur);
  return <ChipGroup label="Type" options={options} value={kind} onChange={(k) => patch({ kind: k })} />;
};
