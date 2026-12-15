import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  DEFAULT_EVENT_START,
  deadlineToIso,
  isEventAdmin,
  eventTimesToIso,
  suggestedListName,
  useCreateListMutation,
  useCreateSubListMutation,
  type List,
  type ListFormDraft,
  type ListType,
} from '@indy-kitty/shared';
import { Button, Field, Input, Select, uiStyles } from '../../components/ui';
import { BelongsToSelect } from '../../components/Events/BelongsToSelect';
import { DeadlineFields } from '../../components/Events/DeadlineFields';
import { EventTimesFields } from '../../components/Events/EventTimesFields';
import { EVENT_LIST_KINDS, EventSubListFields } from '../../components/Events/EventSubListFields';
import { DescriptionField } from '../../components/ListDescription';
import type { RootState } from '../../app/store';
import { LIST_TYPE_LABELS } from '../../components/ListTypeBadge';
import styles from './Lists.module.css';


// Guest lists are made from their event; learning is folded into hobby.
const CREATABLE = (Object.keys(LIST_TYPE_LABELS) as ListType[]).filter((t) => t !== 'guests' && t !== 'learning');
const SUB_LIST_KINDS = EVENT_LIST_KINDS.filter((k) => k.value !== 'guests');

const blank: ListFormDraft = {
  step: 'details',
  name: '',
  description: '',
  type: 'standard',
  deadline: null,
  endsAt: null,
  startTime: DEFAULT_EVENT_START,
  endTime: '',
  allDay: false,
  deadlineTime: '',
  parentId: '',
  eventId: '',
  subListType: 'standard',
  isPrivate: false,
  weeklyQuota: '',
  items: [],
  newItemTitle: '',
  groupId: null,
};

/**
 * A new list: its type, name and deadline (a date, then an optional time). Type Event
 * adds the list to an event you're on, or (none picked) makes a new event with the
 * event form's fields.
 */
export const NewListForm = ({ lists, onDone }: { lists: List[]; onDone: () => void }) => {
  const navigate = useNavigate();
  const myId = useSelector((s: RootState) => s.auth.user?._id);
  const [createList, { isLoading: isCreating }] = useCreateListMutation();
  const [createSubList, { isLoading: isCreatingSub }] = useCreateSubListMutation();
  const [draft, setDraft] = useState<ListFormDraft>(blank);
  const [error, setError] = useState<string | null>(null);
  const patch = (p: Partial<ListFormDraft>) => setDraft((d) => ({ ...d, ...p }));

  const open = lists.filter((l) => !l.archivedAt && l.type !== 'guests');
  const events = open.filter((l) => l.type === 'event');
  const isEvent = draft.type === 'event';
  const event = isEvent ? events.find((e) => e._id === draft.eventId) : undefined;
  const isAdmin = Boolean(event && isEventAdmin(event, myId));
  const isPrivate = draft.isPrivate || !isAdmin;

  const pickEvent = (id: string) => {
    const picked = events.find((e) => e._id === id);
    patch({ eventId: id, ...(picked && !draft.name.trim() && { name: suggestedListName(picked.name, draft.subListType, draft.isPrivate || !isEventAdmin(picked, myId)) }) });
  };

  const create = async (): Promise<string> => {
    const name = draft.name.trim();
    const description = draft.description.trim();
    if (event) return (await createSubList({ parentId: event._id, name, description, type: draft.subListType, isPrivate }).unwrap()).list._id;
    if (isEvent) {
      const dates = eventTimesToIso(draft);
      if (draft.parentId) return (await createSubList({ parentId: draft.parentId, name, description, type: 'event', ...dates }).unwrap()).list._id;
      return (await createList({ name, description, type: 'event', ...dates }).unwrap()).list._id;
    }
    return (await createList({ name, description, type: draft.type, ...deadlineToIso({ deadline: draft.deadline, time: draft.deadlineTime }) }).unwrap()).list._id;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return setError('Name is required');
    if (isEvent && !event && !draft.deadline) return setError('Pick the event’s date');
    setError(null);
    try {
      const id = await create();
      if (isEvent) navigate(`/lists/${id}`);
      else {
        setDraft(blank);
        onDone();
      }
    } catch (err) {
      setError((err as { data?: { error?: string } }).data?.error || 'Failed to create list');
    }
  };

  const nameField = (
    <>
      <Field label="Name">
        {(c) => <Input {...c} value={draft.name} placeholder={isEvent ? 'Declan’s dinner, Moving day…' : 'Groceries, Guitar, Home chores…'} onChange={(e) => patch({ name: e.target.value })} />}
      </Field>
      <DescriptionField value={draft.description} onChange={(description) => patch({ description })} />
    </>
  );

  return (
    <form onSubmit={submit} className={styles.createForm}>
      <div className={styles.formStack}>
        <Field label="Type">
          {(c) => (
            <Select {...c} value={draft.type} onChange={(e) => patch({ type: e.target.value as ListType })}>
              {CREATABLE.map((t) => (
                <option key={t} value={t}>
                  {LIST_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {isEvent ? (
          <>
            <BelongsToSelect
              label="Add to an event"
              noneLabel="None: a new event"
              value={draft.eventId}
              onChange={pickEvent}
              lists={events}
              hint="Pick one you’re on to add this list to it, like a shopping list for a dinner."
            />
            {event ? (
              <EventSubListFields
                kinds={SUB_LIST_KINDS}
                kind={draft.subListType}
                name={draft.name}
                description={draft.description}
                isPrivate={isPrivate}
                isAdmin={isAdmin}
                onChange={(p) => patch({ ...(p.kind && p.kind !== 'guests' && { subListType: p.kind }), ...(p.name !== undefined && { name: p.name }), ...(p.description !== undefined && { description: p.description }), ...(p.isPrivate !== undefined && { isPrivate: p.isPrivate }) })}
              />
            ) : (
              <>
                {nameField}
                <BelongsToSelect value={draft.parentId} onChange={(id) => patch({ parentId: id })} lists={open} hint="The event shows on that list’s page." />
                <EventTimesFields value={draft} onChange={patch} />
              </>
            )}
          </>
        ) : (
          <>
            {nameField}
            <DeadlineFields
              label="Deadline"
              value={{ deadline: draft.deadline, time: draft.deadlineTime }}
              onChange={(p) => patch({ ...('deadline' in p && { deadline: p.deadline }), ...('time' in p && { deadlineTime: p.time }) })}
              hint="Optional. Lists with a date count down on Today."
            />
          </>
        )}
        {error && <p className={uiStyles.error}>{error}</p>}
        <div>
          <Button type="submit" loading={isCreating || isCreatingSub}>
            {event ? 'Add to event' : isEvent ? 'Create event' : 'Create list'}
          </Button>
        </div>
      </div>
    </form>
  );
};
