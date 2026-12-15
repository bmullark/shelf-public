import type { ExerciseDraft, SectionType, WorkoutSectionDraft } from '@indy-kitty/shared';
import { normaliseSupersets, toggleLinkWithNext } from './supersets';
import type { BankTemplate, ProgrammeBuilderAction, ProgrammeBuilderState, SessionDraft } from './types';

let counter = 0;
export const draftId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const emptySections = (): WorkoutSectionDraft[] => [
  { type: 'warmup', exercises: [] },
  { type: 'main', exercises: [] },
  { type: 'cooldown', exercises: [] },
];

export const newSession = (title: string): SessionDraft => ({ key: draftId('session'), title, sections: emptySections() });

export function initialBuilderState(): ProgrammeBuilderState {
  const first = newSession('Day 1');
  return {
    listId: null,
    name: '',
    sessions: [first],
    activeKey: first.key,
    selectedExerciseId: null,
    assignment: null,
    dirty: false,
  };
}

/** Builder draft for a bank exercise, carrying its video/equipment/muscles. */
export function draftFromTemplate(template: BankTemplate, section: SectionType): ExerciseDraft {
  const w = template.metadata?.workout ?? {};
  const carried = Object.fromEntries(
    (['videoUrl', 'equipment', 'muscleGroups'] as const).filter((k) => w[k] !== undefined).map((k) => [k, w[k]])
  );
  return {
    id: draftId('ex'),
    exerciseTemplateId: template._id,
    exerciseName: template.title,
    sets: section === 'main' ? 3 : 1,
    reps: '10',
    rest: section === 'main' ? 90 : 30,
    rpe: 7,
    isSuperset: false,
    ...(Object.keys(carried).length ? { carried } : {}),
  };
}

export const activeSession = (state: ProgrammeBuilderState): SessionDraft =>
  state.sessions.find((s) => s.key === state.activeKey) ?? state.sessions[0];

export function findExercise(session: SessionDraft, id: string) {
  for (const section of session.sections) {
    const index = section.exercises.findIndex((e) => e.id === id);
    if (index >= 0) return { section: section.type, index, draft: section.exercises[index] };
  }
  return null;
}

const mapActive = (state: ProgrammeBuilderState, fn: (session: SessionDraft) => SessionDraft): ProgrammeBuilderState => ({
  ...state,
  dirty: true,
  sessions: state.sessions.map((s) => (s.key === state.activeKey ? fn(s) : s)),
});

const mapSection = (
  session: SessionDraft,
  type: SectionType,
  fn: (exercises: ExerciseDraft[]) => ExerciseDraft[]
): SessionDraft => ({
  ...session,
  sections: session.sections.map((sec) =>
    sec.type === type ? { ...sec, exercises: normaliseSupersets(fn(sec.exercises)) } : sec
  ),
});

const insertAt = <T,>(items: T[], index: number, item: T): T[] => {
  const at = Math.max(0, Math.min(index, items.length));
  return [...items.slice(0, at), item, ...items.slice(at)];
};

export function programmeBuilderReducer(
  state: ProgrammeBuilderState,
  action: ProgrammeBuilderAction
): ProgrammeBuilderState {
  switch (action.type) {
    case 'load':
      return action.state;
    case 'setName':
      return { ...state, name: action.name, dirty: true };
    case 'addSession': {
      const session = newSession(action.title ?? `Day ${state.sessions.length + 1}`);
      return { ...state, sessions: [...state.sessions, session], activeKey: session.key, selectedExerciseId: null, dirty: true };
    }
    case 'renameSession':
      return {
        ...state,
        dirty: true,
        sessions: state.sessions.map((s) => (s.key === action.key ? { ...s, title: action.title } : s)),
      };
    case 'removeSession': {
      if (state.sessions.length <= 1) return state;
      const sessions = state.sessions.filter((s) => s.key !== action.key);
      const activeKey = state.activeKey === action.key ? sessions[0].key : state.activeKey;
      return { ...state, sessions, activeKey, selectedExerciseId: null, dirty: true };
    }
    case 'setActive':
      return { ...state, activeKey: action.key, selectedExerciseId: null };
    case 'insertExercise': {
      const draft = draftFromTemplate(action.template, action.to.section);
      const next = mapActive(state, (s) => mapSection(s, action.to.section, (ex) => insertAt(ex, action.to.index, draft)));
      return { ...next, selectedExerciseId: draft.id };
    }
    case 'moveExercise':
      return mapActive(state, (session) => {
        const from = findExercise(session, action.id);
        if (!from) return session;
        const removed = mapSection(session, from.section, (ex) => ex.filter((e) => e.id !== action.id));
        return mapSection(removed, action.to.section, (ex) => insertAt(ex, action.to.index, from.draft));
      });
    case 'removeExercise': {
      const next = mapActive(state, (session) => {
        const found = findExercise(session, action.id);
        return found ? mapSection(session, found.section, (ex) => ex.filter((e) => e.id !== action.id)) : session;
      });
      return { ...next, selectedExerciseId: state.selectedExerciseId === action.id ? null : state.selectedExerciseId };
    }
    case 'updateExercise':
      return mapActive(state, (session) => {
        const found = findExercise(session, action.draft.id);
        if (!found) return session;
        return mapSection(session, found.section, (ex) => ex.map((e) => (e.id === action.draft.id ? action.draft : e)));
      });
    case 'swapExercise':
      return mapActive(state, (session) => {
        const found = findExercise(session, action.id);
        if (!found) return session;
        const fresh = draftFromTemplate(action.template, found.section);
        const keepPrescription = (e: ExerciseDraft): ExerciseDraft => ({
          ...e,
          exerciseTemplateId: fresh.exerciseTemplateId,
          exerciseName: fresh.exerciseName,
          carried: { ...(e.carried ?? {}), videoUrl: undefined, equipment: undefined, muscleGroups: undefined, ...fresh.carried },
        });
        return mapSection(session, found.section, (ex) => ex.map((e) => (e.id === action.id ? keepPrescription(e) : e)));
      });
    case 'toggleLinkNext':
      return mapActive(state, (session) => {
        const found = findExercise(session, action.id);
        if (!found) return session;
        return {
          ...session,
          sections: session.sections.map((sec) =>
            sec.type === found.section ? { ...sec, exercises: toggleLinkWithNext(sec.exercises, found.index) } : sec
          ),
        };
      });
    case 'select':
      return { ...state, selectedExerciseId: action.id };
    case 'markSaved':
      return { ...state, listId: action.listId, dirty: false };
    default:
      return state;
  }
}
