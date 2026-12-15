import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  useGetEventQuery,
  useGetListsQuery,
  eventFormReducer,
  initialEventForm,
  type EventEditScope,
  type EventFormState,
  type List,
  type OccurrenceRef,
} from '@indy-kitty/shared';
import { useEventSave } from './useEventSave';

interface EventFormContextValue extends EventFormState {
  patch: (patch: Partial<EventFormState>) => void;
  toggleDay: (day: number) => void;
  lists: List[];
  isEdit: boolean;
  /** New events can switch to recurring, except inside an event (that's a one-off part of it). */
  canRecur: boolean;
  /** Set when editing was opened from one occurrence (time edits ask this vs all). */
  occurrence?: OccurrenceRef;
  isSaving: boolean;
  error: string | null;
  askingScope: boolean;
  chooseScope: (scope: EventEditScope | null) => Promise<void>;
  submit: () => Promise<void>;
}

const EventFormContext = createContext<EventFormContextValue | null>(null);

/** Owns the event draft (shared reducer) plus load/save; field groups read it
 *  via {@link useEventForm}. An occurrence arrives in router state from its card;
 *  `?date=` pre-fills the day, `?listId=` makes it inside that list, `?recurring=true`
 *  starts on the schedule. */
export const EventFormProvider = ({ children }: { children: ReactNode }) => {
  const { id: eventId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const occurrence = (location.state as { occurrence?: OccurrenceRef } | null)?.occurrence;
  const parentId = searchParams.get('listId') ?? undefined;
  const [state, dispatch] = useReducer(eventFormReducer, searchParams, (params) =>
    initialEventForm({
      listId: params.get('listId') ?? undefined,
      date: params.get('date') ?? undefined,
      recurring: params.get('recurring') === 'true',
    })
  );

  const { data: existing } = useGetEventQuery(eventId as string, { skip: !eventId });
  const { data: listsData } = useGetListsQuery();
  const saved = useMemo(
    () => (existing?.event ? eventFormReducer(initialEventForm(), { type: 'hydrate', task: existing.event }) : null),
    [existing?.event]
  );
  const { submit: save, chooseScope, askingScope, error, isSaving } = useEventSave({ eventId, occurrence, saved });

  useEffect(() => {
    if (!existing?.event) return;
    dispatch({ type: 'hydrate', task: existing.event });
    if (occurrence) dispatch({ type: 'patch', patch: { startTime: occurrence.startTime } });
  }, [existing?.event, occurrence]);

  const patch = useCallback((p: Partial<EventFormState>) => dispatch({ type: 'patch', patch: p }), []);
  const toggleDay = useCallback((day: number) => dispatch({ type: 'toggleDay', day }), []);
  const submit = useCallback(() => save(state), [save, state]);

  const lists = useMemo(() => (listsData?.lists ?? []).filter((l) => !l.archivedAt), [listsData]);
  const parentIsEvent = lists.find((l) => l._id === parentId)?.type === 'event';

  const value = useMemo<EventFormContextValue>(
    () => ({
      ...state,
      patch,
      toggleDay,
      lists,
      isEdit: Boolean(eventId),
      canRecur: !eventId && !parentIsEvent,
      occurrence,
      isSaving,
      error,
      askingScope,
      chooseScope,
      submit,
    }),
    [state, patch, toggleDay, lists, eventId, parentIsEvent, occurrence, isSaving, error, askingScope, chooseScope, submit]
  );

  return <EventFormContext.Provider value={value}>{children}</EventFormContext.Provider>;
};

export const useEventForm = (): EventFormContextValue => {
  const ctx = useContext(EventFormContext);
  if (!ctx) throw new Error('useEventForm must be used within an EventFormProvider');
  return ctx;
};
