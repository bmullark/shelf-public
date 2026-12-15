import type { RecurrenceType } from '@indy-kitty/shared';

/** Which dialog is open on the event page. One at a time. */
export type EventDialog =
  | { kind: 'none' }
  | { kind: 'add' }
  | { kind: 'task'; recurrence: RecurrenceType }
  | { kind: 'people' }
  | { kind: 'peopleList' }
  | { kind: 'edit' }
  | { kind: 'decline' }
  | { kind: 'removePerson'; personId: string }
  | { kind: 'newList' };

export type EventDialogAction = { type: 'open'; dialog: EventDialog } | { type: 'close' };

export const closedDialog: EventDialog = { kind: 'none' };

export function eventDialogReducer(_state: EventDialog, action: EventDialogAction): EventDialog {
  return action.type === 'open' ? action.dialog : closedDialog;
}
