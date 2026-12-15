import type { ReviewExercise, TaskFormState } from './types';

export const initialTaskFormState: TaskFormState = {
  step: 'basic-info',
  title: '',
  description: '',
  deadline: new Date(),
  typeId: '',
  focusMinutes: null,
  listId: '',
  subListId: '',
  selectedItems: [],
  recurrence: null,
  assignees: [],
  priority: undefined,
  effort: '',
  newListName: '',
  reviewExercises: [],
  saveAsWorkoutName: '',
  isSavingWorkout: false,
  showTypeModal: false,
  showListModal: false,
  showSubListModal: false,
  showItemsModal: false,
  showCreateListModal: false,
  showWorkoutSelectionModal: false,
  showExistingWorkoutsModal: false,
  showRecurrenceModal: false,
  showAssigneeModal: false,
};

export type TaskFormAction = { type: 'patch'; patch: Partial<TaskFormState> };

export function taskFormReducer(state: TaskFormState, action: TaskFormAction): TaskFormState {
  switch (action.type) {
    case 'patch':
      return { ...state, ...action.patch };
    default:
      return state;
  }
}

type WorkoutMeta = Record<string, unknown> | undefined;
const str = (v: unknown) => (v != null ? String(v) : '');

/** A picked exercise template as an editable row on the preview step. */
export const toReviewExercise = (
  id: string,
  template: { title?: string; metadata?: { workout?: WorkoutMeta } } | undefined,
): ReviewExercise => {
  const w = template?.metadata?.workout;
  return { id, title: template?.title || 'Unknown exercise', sets: str(w?.sets), reps: str(w?.reps), rest: str(w?.rest), effort: str(w?.rpe) };
};

/** "3 sets, × 12 reps, 90s rest, RPE 7" from an edited exercise row. */
export const exerciseInstruction = (e: ReviewExercise): string =>
  [e.sets && `${e.sets} sets`, e.reps && `× ${e.reps} reps`, e.rest && `${e.rest} rest`, e.effort && `RPE ${e.effort}`]
    .filter(Boolean)
    .join(', ');

/** The create/update body for the full (non-quick) task form. */
export const buildTaskPayload = (state: TaskFormState, isWorkoutType: boolean): Record<string, unknown> => {
  const items =
    isWorkoutType && state.reviewExercises.length > 0
      ? state.reviewExercises.map((e) => ({ id: e.id, instruction: exerciseInstruction(e) }))
      : state.selectedItems.length > 0
        ? state.selectedItems
        : undefined;
  return {
    title: state.title.trim(),
    description: state.description.trim() || undefined,
    type: state.typeId || undefined,
    list: state.listId || undefined,
    subList: state.subListId || null,
    deadline: state.deadline.getTime().toString(),
    recurrence: state.recurrence || undefined,
    assignees: state.assignees.length > 0 ? state.assignees.map((a) => a._id) : undefined,
    priority: state.priority,
    effort: state.effort.trim() ? Number(state.effort) : undefined,
    items,
    ...(state.focusMinutes && state.typeId ? { metadata: { targetMinutes: state.focusMinutes } } : {}),
  };
};
