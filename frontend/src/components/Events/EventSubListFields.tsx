import type { SubListType } from '@indy-kitty/shared';
import { ChipGroup, Field, Input } from '../ui';
import { DescriptionField } from '../ListDescription';
import styles from './Events.module.css';

export type EventListKind = SubListType | 'guests';

export const EVENT_LIST_KINDS: { value: EventListKind; label: string }[] = [
  { value: 'standard', label: 'To-do' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'project', label: 'Project' },
  { value: 'guests', label: 'Guest list' },
];

type Audience = 'everyone' | 'me';

interface EventSubListFieldsProps {
  kinds: { value: EventListKind; label: string }[];
  kind: EventListKind;
  name: string;
  description: string;
  isPrivate: boolean;
  /** Admins can share the list with everyone on the event; others make private ones. */
  isAdmin: boolean;
  onChange: (patch: { kind?: EventListKind; name?: string; description?: string; isPrivate?: boolean }) => void;
  autoFocus?: boolean;
}

/** A list inside an event: its kind, name and who sees it. Used by the event's + menu
 *  and by the new-list form when adding to an existing event. */
export const EventSubListFields = ({ kinds, kind, name, description, isPrivate, isAdmin, onChange, autoFocus }: EventSubListFieldsProps) => {
  const audiences: { value: Audience; label: string }[] = [
    ...(isAdmin ? [{ value: 'everyone' as const, label: 'Everyone on the event' }] : []),
    { value: 'me', label: 'Only me' },
  ];
  return (
    <>
      <ChipGroup label="Kind of list" options={kinds} value={kind} onChange={(k) => onChange({ kind: k })} />
      {kind === 'guests' ? (
        <p className={styles.note}>RSVP tracking for a big event, like a wedding.</p>
      ) : (
        <>
          <Field label="Name">{(c) => <Input {...c} value={name} onChange={(e) => onChange({ name: e.target.value })} autoFocus={autoFocus} />}</Field>
          <DescriptionField value={description} onChange={(v) => onChange({ description: v })} />
          <ChipGroup label="Who sees it" options={audiences} value={isPrivate ? 'me' : 'everyone'} onChange={(a) => onChange({ isPrivate: a === 'me' })} />
          <p className={styles.note}>
            {isPrivate ? 'Only you see the list and its row on the event.' : 'Everyone on the event can see and tick it off.'}
          </p>
        </>
      )}
    </>
  );
};
