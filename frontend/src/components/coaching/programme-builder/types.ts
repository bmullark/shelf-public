import type { ExerciseDraft, ProgrammeAssignment, SectionType, Task, WorkoutSectionDraft } from '@indy-kitty/shared';

export interface SessionDraft {
  /** Client-side key (stable across renames); `taskId` is set once persisted. */
  key: string;
  taskId?: string;
  title: string;
  sections: WorkoutSectionDraft[];
}

export interface ProgrammeBuilderState {
  listId: string | null;
  name: string;
  sessions: SessionDraft[];
  activeKey: string;
  selectedExerciseId: string | null;
  assignment: ProgrammeAssignment | null;
  dirty: boolean;
}

export interface BankTemplate {
  _id: string;
  title: string;
  metadata?: Task['metadata'];
}

export interface ExerciseLocation {
  section: SectionType;
  index: number;
}

export type ProgrammeBuilderAction =
  | { type: 'load'; state: ProgrammeBuilderState }
  | { type: 'setName'; name: string }
  | { type: 'addSession'; title?: string }
  | { type: 'renameSession'; key: string; title: string }
  | { type: 'removeSession'; key: string }
  | { type: 'setActive'; key: string }
  | { type: 'insertExercise'; template: BankTemplate; to: ExerciseLocation }
  | { type: 'moveExercise'; id: string; to: ExerciseLocation }
  | { type: 'removeExercise'; id: string }
  | { type: 'updateExercise'; draft: ExerciseDraft }
  | { type: 'swapExercise'; id: string; template: BankTemplate }
  | { type: 'toggleLinkNext'; id: string }
  | { type: 'select'; id: string | null }
  | { type: 'markSaved'; listId: string };
