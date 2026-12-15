import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useCreateEventMutation,
  useCreateListMutation,
  useCreateSubListMutation,
  toDatedListPayload,
  useUpdateEventMutation,
  useSetEventOccurrenceMutation,
  needsEditScope,
  eventEditWrites,
  toEventPayload,
  validateEventForm,
  type EventEditScope,
  type EventFormState,
  type OccurrenceRef,
} from '@indy-kitty/shared';

interface Args {
  eventId?: string;
  /** Set when editing was opened from one occurrence. */
  occurrence?: OccurrenceRef;
  /** The saved series, hydrated into form shape (edit only). */
  saved: EventFormState | null;
}

/** Create a one-off or recurring event, or update a recurring one. Opened from an occurrence, a time change first asks
 *  "This event / All events" (`askingScope`); answer with `chooseScope`. */
export const useEventSave = ({ eventId, occurrence, saved }: Args) => {
  const navigate = useNavigate();
  const [createEvent, { isLoading: isCreating }] = useCreateEventMutation();
  const [updateEvent, { isLoading: isUpdating }] = useUpdateEventMutation();
  const [setOccurrence, { isLoading: isMoving }] = useSetEventOccurrenceMutation();
  const [createList, { isLoading: isCreatingList }] = useCreateListMutation();
  const [createSubList, { isLoading: isCreatingSubList }] = useCreateSubListMutation();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<EventFormState | null>(null);

  const write = useCallback(
    async (draft: EventFormState, scope: EventEditScope) => {
      try {
        // One-off or deadline: a dated list (event or project), inside the chosen list when there is one.
        if (!eventId && draft.kind !== 'recurring') {
          const payload = toDatedListPayload(draft);
          const { list } = draft.listId
            ? await createSubList({ parentId: draft.listId, ...payload }).unwrap()
            : await createList(payload).unwrap();
          navigate(`/lists/${list._id}`, { replace: true });
          return;
        }
        if (!eventId) {
          const result = await createEvent(toEventPayload(draft)).unwrap();
          navigate(`/events/${result.event._id}`, { replace: true });
          return;
        }
        const { move, update } = eventEditWrites({ eventId, saved, occurrence, draft, scope });
        if (move) await setOccurrence(move).unwrap();
        if (update) await updateEvent(update).unwrap();
        navigate(`/events/${eventId}`, { replace: true });
      } catch (err) {
        console.error('Failed to save event:', err);
        setError('Could not save the event. Please try again.');
      }
    },
    [eventId, saved, occurrence, createEvent, updateEvent, setOccurrence, createList, createSubList, navigate]
  );

  const submit = useCallback(
    async (draft: EventFormState) => {
      const problem = validateEventForm(draft);
      setError(problem);
      if (problem) return;
      if (eventId && needsEditScope(saved, occurrence, draft)) {
        setPending(draft);
        return;
      }
      await write(draft, 'all');
    },
    [eventId, saved, occurrence, write]
  );

  const chooseScope = useCallback(
    async (scope: EventEditScope | null) => {
      const draft = pending;
      setPending(null);
      if (draft && scope) await write(draft, scope);
    },
    [pending, write]
  );

  return { submit, chooseScope, askingScope: pending !== null, error, isSaving: isCreating || isUpdating || isMoving || isCreatingList || isCreatingSubList };
};
