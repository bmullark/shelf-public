import type { CreateNoteRequest, List, Note, NoteVisibility, Task, UpdateNoteRequest } from '../types';
import { defaultNoteVisibility } from './notes';

/** What a new note is attached to. With no list, the form lets the user pick one. */
export interface NoteTarget {
  list?: List | null;
  task?: string | null;
}

/** What the Home "Add" sheet makes. */
export type CaptureKind = 'task' | 'note';

export interface NoteFormState {
  open: boolean;
  /** Opened from Home "Add": the sheet shows a Task | Note toggle. */
  capture: boolean;
  kind: CaptureKind;
  /** The kind last picked on the toggle; the next "Add" starts on it. */
  lastCaptureKind: CaptureKind;
  /** True when the note's list is set by where it was opened, so there's no list picker. */
  listFixed: boolean;
  target: NoteTarget;
  editing: Note | null;
  title: string;
  body: string;
  visibility: NoteVisibility;
  /** Task mode: make it a Focus task with this many minutes on its timer. */
  focusMinutes: number | null;
  /** Quick add from Home: the day (YYYY-MM-DD) whose plan a new task goes on. */
  planDate: string | null;
  /** Put the new task on `planDate`'s plan (on by default). */
  onPlan: boolean;
}

export type NoteFormAction =
  | { type: 'new'; target: NoteTarget }
  | { type: 'capture'; planDate?: string }
  | { type: 'kind'; value: CaptureKind }
  | { type: 'edit'; note: Note; list?: List | null }
  | { type: 'close' }
  | { type: 'title'; value: string }
  | { type: 'body'; value: string }
  | { type: 'visibility'; value: NoteVisibility }
  | { type: 'focus'; minutes: number | null }
  | { type: 'onPlan'; value: boolean }
  | { type: 'pickList'; list: List };

export const closedNoteForm: NoteFormState = {
  open: false,
  capture: false,
  kind: 'note',
  lastCaptureKind: 'task',
  listFixed: false,
  target: {},
  editing: null,
  title: '',
  body: '',
  visibility: 'private',
  focusMinutes: null,
  planDate: null,
  onPlan: true,
};

export function noteFormReducer(state: NoteFormState, action: NoteFormAction): NoteFormState {
  switch (action.type) {
    case 'new':
      return {
        ...closedNoteForm,
        lastCaptureKind: state.lastCaptureKind,
        open: true,
        listFixed: Boolean(action.target.list),
        target: action.target,
        visibility: defaultNoteVisibility(action.target.list),
      };
    case 'capture':
      return {
        ...closedNoteForm,
        open: true,
        capture: true,
        kind: state.lastCaptureKind,
        lastCaptureKind: state.lastCaptureKind,
        planDate: action.planDate ?? null,
      };
    case 'kind':
      return { ...state, kind: action.value, lastCaptureKind: action.value };
    case 'edit':
      return {
        ...closedNoteForm,
        lastCaptureKind: state.lastCaptureKind,
        open: true,
        listFixed: true,
        target: { list: action.list ?? null, task: action.note.task },
        editing: action.note,
        title: action.note.title,
        body: action.note.body,
        visibility: action.note.visibility,
      };
    case 'close':
      return { ...closedNoteForm, lastCaptureKind: state.lastCaptureKind };
    case 'title':
      return { ...state, title: action.value };
    case 'body':
      return { ...state, body: action.value };
    case 'visibility':
      return { ...state, visibility: action.value };
    case 'focus':
      return { ...state, focusMinutes: action.minutes };
    case 'onPlan':
      return { ...state, onPlan: action.value };
    case 'pickList':
      return { ...state, target: { ...state.target, list: action.list }, visibility: defaultNoteVisibility(action.list) };
    default:
      return state;
  }
}

/** The day a Quick add task goes on the plan for, or null when it stays off any plan. */
export const capturePlanDate = (state: NoteFormState): string | null =>
  state.capture && state.kind === 'task' && state.onPlan ? state.planDate : null;

export const canSaveNote = (state: NoteFormState): boolean => state.title.trim().length > 0;

const formFields = (state: NoteFormState) => ({ title: state.title.trim(), body: state.body.trim(), visibility: state.visibility });

/** The create request for a new note. With no list chosen, the server uses the default list. */
export const noteCreateRequest = (state: NoteFormState): CreateNoteRequest => ({
  ...formFields(state),
  ...(state.target.list ? { list: state.target.list._id } : {}),
  ...(state.target.task ? { task: state.target.task } : {}),
});

export const noteUpdateRequest = (state: NoteFormState & { editing: Note }): UpdateNoteRequest => ({
  id: state.editing._id,
  ...formFields(state),
});

/** The create request for a task from the Quick add sheet. A focus time makes it a Focus task
 *  (`focusTypeId`) with the minutes in `metadata.targetMinutes`. */
export const captureTaskRequest = (state: NoteFormState, focusTypeId?: string): Partial<Task> => ({
  title: state.title.trim(),
  ...(state.target.list ? { list: state.target.list._id } : {}),
  ...(state.focusMinutes && focusTypeId ? { type: focusTypeId, metadata: { targetMinutes: state.focusMinutes } } : {}),
});
