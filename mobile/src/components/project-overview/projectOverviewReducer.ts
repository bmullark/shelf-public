/** Which sheet or modal is open on the project overview. One at a time. */
export type ProjectSheet =
  | { kind: 'none' }
  | { kind: 'add' }
  | { kind: 'task' }
  | { kind: 'newList' }
  | { kind: 'members' }
  | { kind: 'editMenu' }
  | { kind: 'actions' };

export type ProjectSheetAction = { type: 'open'; sheet: ProjectSheet } | { type: 'close' };

export const closedSheet: ProjectSheet = { kind: 'none' };

export function projectSheetReducer(_state: ProjectSheet, action: ProjectSheetAction): ProjectSheet {
  return action.type === 'open' ? action.sheet : closedSheet;
}
