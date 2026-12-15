/** Which sheet or modal is open on the event overview. One at a time. */
export type EventSheet =
  | { kind: 'none' }
  | { kind: 'add' }
  | { kind: 'task' }
  | { kind: 'people' }
  | { kind: 'peopleList' }
  | { kind: 'person'; personId: string }
  | { kind: 'newList' };

export type EventSheetAction = { type: 'open'; sheet: EventSheet } | { type: 'close' };

export const closedSheet: EventSheet = { kind: 'none' };

export function eventSheetReducer(_state: EventSheet, action: EventSheetAction): EventSheet {
  return action.type === 'open' ? action.sheet : closedSheet;
}
