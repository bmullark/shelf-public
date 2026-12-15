import type { RecurrenceType, User } from '@indy-kitty/shared';

export type WizardStep = 'basic-info' | 'details' | 'preview';

export interface SelectedItem {
  id: string;
  instruction: string;
}

export interface ReviewExercise {
  id: string;
  title: string;
  sets: string;
  reps: string;
  rest: string;
  effort: string;
}

/** The full task-form draft + wizard UI state. */
export interface TaskFormState {
  step: WizardStep;
  title: string;
  description: string;
  deadline: Date;
  typeId: string;
  /** Minutes on a Focus task's timer (set with the Focus chip). */
  focusMinutes: number | null;
  listId: string;
  subListId: string;
  selectedItems: SelectedItem[];
  recurrence: RecurrenceType;
  assignees: User[];
  priority: number | undefined;
  effort: string;
  newListName: string;
  reviewExercises: ReviewExercise[];
  saveAsWorkoutName: string;
  isSavingWorkout: boolean;
  // Modal / picker visibility
  showTypeModal: boolean;
  showListModal: boolean;
  showSubListModal: boolean;
  showItemsModal: boolean;
  showCreateListModal: boolean;
  showWorkoutSelectionModal: boolean;
  showExistingWorkoutsModal: boolean;
  showRecurrenceModal: boolean;
  showAssigneeModal: boolean;
}
