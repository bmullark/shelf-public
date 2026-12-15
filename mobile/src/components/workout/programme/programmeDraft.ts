import type { List, Task } from '@indy-kitty/shared';

/** The unsaved edits to a programme. Sessions are held by id; their titles
 *  stay live, so a session edited in the builder meanwhile shows its new name. */
export interface ProgrammeDraft {
  name: string;
  description: string;
  order: string[];
  removed: string[];
}

export type ProgrammeDraftAction =
  | { type: 'init'; draft: ProgrammeDraft }
  | { type: 'setName'; value: string }
  | { type: 'setDescription'; value: string }
  /** `visible` is the order on screen, which includes sessions added since opening. */
  | { type: 'move'; id: string; by: -1 | 1; visible: string[] }
  | { type: 'remove'; id: string }
  | { type: 'undoRemove'; id: string };

export const initialDraft = (list: List, sessions: Task[]): ProgrammeDraft => ({
  name: list.name,
  description: list.description ?? '',
  order: sessions.map((s) => s._id),
  removed: [],
});

export const programmeDraftReducer = (draft: ProgrammeDraft, action: ProgrammeDraftAction): ProgrammeDraft => {
  switch (action.type) {
    case 'init':
      return action.draft;
    case 'setName':
      return { ...draft, name: action.value };
    case 'setDescription':
      return { ...draft, description: action.value };
    case 'move': {
      const order = [...action.visible];
      const from = order.indexOf(action.id);
      const to = from + action.by;
      if (from === -1 || to < 0 || to >= order.length) return draft;
      [order[from], order[to]] = [order[to], order[from]];
      return { ...draft, order };
    }
    case 'remove':
      return draft.removed.includes(action.id) ? draft : { ...draft, removed: [...draft.removed, action.id] };
    case 'undoRemove':
      return { ...draft, removed: draft.removed.filter((id) => id !== action.id) };
    default:
      return draft;
  }
};

/** The sessions in draft order. Sessions added since the editor opened go last. */
export const orderedSessions = (draft: ProgrammeDraft, sessions: Task[]): Task[] => {
  const byId = new Map(sessions.map((s) => [s._id, s]));
  const known = draft.order.map((id) => byId.get(id)).filter((s): s is Task => Boolean(s));
  const added = sessions.filter((s) => !draft.order.includes(s._id));
  return [...known, ...added];
};

export interface ProgrammeSaveOps {
  listPatch: { name?: string; description?: string } | null;
  sortOrders: Array<{ id: string; sortOrder: number }>;
  archiveIds: string[];
}

/** The writes that turn the saved programme into the draft. */
export const programmeSaveOps = (list: List, sessions: Task[], draft: ProgrammeDraft): ProgrammeSaveOps => {
  const listPatch: { name?: string; description?: string } = {};
  const name = draft.name.trim();
  if (name && name !== list.name) listPatch.name = name;
  const description = draft.description.trim();
  if (description !== (list.description ?? '')) listPatch.description = description;

  // Renumber only when the order changed, so older programmes (every session
  // at 0) aren't rewritten just by opening and saving.
  const isKept = (s: Task) => !draft.removed.includes(s._id);
  const kept = orderedSessions(draft, sessions).filter(isKept);
  const saved = sessions.filter(isKept);
  const reordered = kept.some((s, i) => s._id !== saved[i]?._id);
  const sortOrders = reordered
    ? kept.map((s, index) => ({ id: s._id, sortOrder: index })).filter((s, i) => kept[i].sortOrder !== s.sortOrder)
    : [];

  return {
    listPatch: Object.keys(listPatch).length > 0 ? listPatch : null,
    sortOrders,
    archiveIds: draft.removed.filter((id) => sessions.some((s) => s._id === id)),
  };
};
