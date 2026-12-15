import { showDialog } from '@indy-kitty/ui-primitives';
import { useNotificationActions as useSharedNotificationActions, type NotificationActionsUi } from '@indy-kitty/shared';

const MOBILE_UI: NotificationActionsUi = {
  confirmDecline: (title, message) =>
    new Promise((resolve) =>
      showDialog(title, message, [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Decline', style: 'destructive', onPress: () => resolve(true) },
      ]),
    ),
  onError: (message) => showDialog('Error', message),
};

/** Accept / decline handlers for notifications that still await a response, with native dialogs. */
export const useNotificationActions = () => useSharedNotificationActions(MOBILE_UI);
