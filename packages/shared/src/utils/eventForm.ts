import type {
  CreateEventRequest,
  DeadlineDraft,
  EventKind,
  EventTimesDraft,
  OccurrenceRef,
  SetOccurrenceRequest,
  Task,
  UpdateEventRequest,
} from '../types';
import { dayKey } from './calendar';
import { deviceTimeZone } from './events';
import { DEFAULT_EVENT_START, deadlineToIso, eventTimesToIso } from './eventTimes';

/**
 * Draft state for a new event (one-off, recurring or a deadline) or for editing a
 * recurring one. One-off events are saved as dated event lists (`once`), deadlines as
 * project lists due on a date (`due`), recurring ones as a task with `eventSchedule`
 * (the remaining fields).
 */
export interface EventFormState {
  kind: EventKind;
  /** One-off only: when it starts and ends. */
  once: EventTimesDraft;
  /** Deadline only: when it's due. */
  due: DeadlineDraft;
  title: string;
  description: string;
  listId: string;
  daysOfWeek: number[];
  startTime: string;
  durationMinutes: number;
  intervalWeeks: number;
  startDate: string;
  endDate: string | null;
  location: string;
  timezone: string;
}

export type EventFormAction =
  | { type: 'patch'; patch: Partial<EventFormState> }
  | { type: 'toggleDay'; day: number }
  | { type: 'hydrate'; task: Task };

export const DURATION_OPTIONS = [30, 45, 60, 90, 120];
export const INTERVAL_OPTIONS = [
  { value: 1, label: 'Weekly' },
  { value: 2, label: 'Every 2 weeks' },
  { value: 3, label: 'Every 3 weeks' },
  { value: 4, label: 'Every 4 weeks' },
];

/**
 * A blank event. `date` ('YYYY-MM-DD', e.g. the calendar day tapped) pre-fills the
 * one-off date and the recurring start day; `recurring` starts on the schedule form; `title` and
 * `description` carry over from the list wizard's first page.
 */
export const initialEventForm = (
  opts: { listId?: string; today?: Date; date?: string; recurring?: boolean; title?: string; description?: string } = {}
): EventFormState => {
  const today = opts.today ?? new Date();
  const day = opts.date ?? dayKey(today);
  const [y, m, d] = day.split('-').map(Number);
  return {
    kind: opts.recurring ? 'recurring' : 'once',
    once: { deadline: day, endsAt: null, startTime: DEFAULT_EVENT_START, endTime: '', allDay: false },
    due: { deadline: day, time: '' },
    title: opts.title ?? '',
    description: opts.description ?? '',
    listId: opts.listId ?? '',
    daysOfWeek: [new Date(y, m - 1, d).getDay()],
    startTime: '09:00',
    durationMinutes: 60,
    intervalWeeks: 1,
    startDate: day,
    endDate: null,
    location: '',
    timezone: deviceTimeZone(),
  };
};

const idOf = (v: unknown): string => (typeof v === 'string' ? v : (v as { _id?: string } | null)?._id ?? '');

export const eventFormReducer = (state: EventFormState, action: EventFormAction): EventFormState => {
  switch (action.type) {
    case 'patch':
      return { ...state, ...action.patch };
    case 'toggleDay': {
      const has = state.daysOfWeek.includes(action.day);
      return { ...state, daysOfWeek: has ? state.daysOfWeek.filter((d) => d !== action.day) : [...state.daysOfWeek, action.day] };
    }
    case 'hydrate': {
      const s = action.task.eventSchedule;
      if (!s) return state;
      return {
        ...state,
        kind: 'recurring',
        title: action.task.title,
        description: action.task.description ?? '',
        listId: idOf(action.task.list),
        daysOfWeek: s.daysOfWeek,
        startTime: s.startTime,
        durationMinutes: s.durationMinutes,
        intervalWeeks: s.intervalWeeks,
        startDate: s.startDate,
        endDate: s.endDate ?? null,
        location: s.location ?? '',
        timezone: s.timezone,
      };
    }
    default:
      return state;
  }
};

/** First validation problem, or null when the draft can be saved. */
export const validateEventForm = (state: EventFormState): string | null => {
  if (!state.title.trim()) return 'Give the event a name';
  if (state.kind === 'once') return state.once.deadline ? null : 'Pick a date';
  if (state.kind === 'deadline') return state.due.deadline ? null : 'Pick the date it’s due';
  if (state.daysOfWeek.length === 0) return 'Pick at least one day';
  if (state.endDate && state.endDate < state.startDate) return 'The end date is before the start date';
  return null;
};

export const toEventPayload = (state: EventFormState): CreateEventRequest => ({
  title: state.title.trim(),
  description: state.description.trim() || undefined,
  list: state.listId || null,
  eventSchedule: {
    daysOfWeek: [...state.daysOfWeek].sort(),
    startTime: state.startTime,
    durationMinutes: state.durationMinutes,
    intervalWeeks: state.intervalWeeks,
    startDate: state.startDate,
    endDate: state.endDate,
    location: state.location.trim(),
    timezone: state.timezone,
  },
});

/** A one-off event as a dated event list (`POST /lists`, or `/lists/:id/sub-lists` inside a list). */
export const toOneOffEventPayload = (state: EventFormState) => ({
  name: state.title.trim(),
  description: state.description.trim(),
  type: 'event' as const,
  ...eventTimesToIso(state.once),
});

/** A deadline as a project list due on its date (and time, when set). */
export const toDeadlinePayload = (state: EventFormState) => ({
  name: state.title.trim(),
  description: state.description.trim(),
  type: 'project' as const,
  ...deadlineToIso(state.due),
});

/** A new one-off event or deadline: the list to create, in the chosen list when there is one. */
export const toDatedListPayload = (state: EventFormState) =>
  state.kind === 'deadline' ? toDeadlinePayload(state) : toOneOffEventPayload(state);

/** Editing from one occurrence: did the time change, and did anything else? */
export const occurrenceEditChanges = (saved: EventFormState, draft: EventFormState) => {
  const withoutTime = (s: EventFormState) => JSON.stringify(toEventPayload({ ...s, startTime: '' }));
  return {
    timeChanged: saved.startTime !== draft.startTime,
    otherChanged: withoutTime(saved) !== withoutTime(draft),
  };
};

export type EventEditScope = 'this' | 'all';

/** Opened from one occurrence and its time changed: ask "This event / All events". */
export const needsEditScope = (saved: EventFormState | null, occurrence: OccurrenceRef | undefined, draft: EventFormState): boolean =>
  Boolean(saved && occurrence) && occurrenceEditChanges({ ...saved!, startTime: occurrence!.startTime }, draft).timeChanged;

/** The writes that save an edit. "This event" moves only that occurrence (an exception)
 *  and keeps the series time; any other changes still go to the series. */
export const eventEditWrites = (opts: {
  eventId: string;
  saved: EventFormState | null;
  occurrence?: OccurrenceRef;
  draft: EventFormState;
  scope: EventEditScope;
}): { move: SetOccurrenceRequest | null; update: UpdateEventRequest | null } => {
  const { eventId, saved, occurrence, draft, scope } = opts;
  if (scope === 'all' || !saved || !occurrence) {
    return { move: null, update: { id: eventId, ...toEventPayload(draft) } };
  }
  const { otherChanged } = occurrenceEditChanges({ ...saved, startTime: occurrence.startTime }, draft);
  return {
    move: { id: eventId, date: occurrence.occurrenceDate, status: 'moved', newDate: occurrence.date, newStartTime: draft.startTime },
    update: otherChanged ? { id: eventId, ...toEventPayload({ ...draft, startTime: saved.startTime }) } : null,
  };
};
