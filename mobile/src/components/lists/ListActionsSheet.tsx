import React, { useState } from 'react';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow, showDialog } from '@indy-kitty/ui-primitives';
import { isFinishedEvent, useArchiveListMutation, useDeleteListMutation, type List } from '@indy-kitty/shared';
import { useAppSelector } from '../../store/hooks';
import { ConfirmDialog } from '../ConfirmDialog';

const ownerId = (list: Pick<List, 'owner'>) => (typeof list.owner === 'string' ? list.owner : list.owner?._id);

interface ListActionsSheetProps {
  /** The list acted on; null hides the sheet. */
  list: Pick<List, '_id' | 'name' | 'type' | 'owner' | 'archivedAt' | 'deadline' | 'endsAt'> | null;
  onClose: () => void;
  /** After a successful archive, restore or delete (e.g. leave the list's screen). */
  onDone?: () => void;
  /** Offer "Share progress with my circle" (any member can). */
  onShareWithCircle?: () => void;
}

/**
 * Long-press actions on a list or event: share its progress with your circle,
 * archive it (or restore it, from the archive),
 * or delete it for good. Owner only. A past event can't be restored: it would be
 * archived again straight away.
 */
export const ListActionsSheet: React.FC<ListActionsSheetProps> = ({ list, onClose, onDone, onShareWithCircle }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const myId = useAppSelector((s) => s.auth?.user?._id);
  const [archiveList] = useArchiveListMutation();
  const [deleteList] = useDeleteListMutation();
  const [confirming, setConfirming] = useState<Pick<List, '_id' | 'name' | 'type'> | null>(null);
  const isOwner = Boolean(list && ownerId(list) === myId);
  const noun = list?.type === 'event' ? 'event' : 'list';
  const archived = Boolean(list?.archivedAt);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      onDone?.();
    } catch {
      showDialog('Something went wrong', 'Please try again.');
    }
  };

  return (
    <>
      <BottomSheet visible={Boolean(list)} onClose={onClose} title={list?.name} bottomInset={insets.bottom}>
        {onShareWithCircle && !archived && (
          <ListRow
            title="Share progress with my circle"
            subtitle="Friends or a group see how it's going. They can't edit it."
            onPress={onShareWithCircle}
          />
        )}
        {isOwner ? (
          <>
            {!archived && (
              <ListRow
                title="Archive"
                subtitle={`Hides the ${noun}. Find it again under More → Archive${noun === 'event' ? ' or in the calendar' : ''}.`}
                onPress={() => {
                  const id = list!._id;
                  onClose();
                  run(() => archiveList({ id }).unwrap());
                }}
              />
            )}
            {archived && !isFinishedEvent(list!) && (
              <ListRow
                title="Restore"
                subtitle="Puts it back in your Lists."
                onPress={() => {
                  const id = list!._id;
                  onClose();
                  run(() => archiveList({ id, archived: false }).unwrap());
                }}
              />
            )}
            <ListRow
              title="Delete"
              subtitle="Removes it and everything on it for everyone."
              destructive
              onPress={() => {
                setConfirming(list);
                onClose();
              }}
            />
          </>
        ) : (
          <Text style={{ color: theme.roles.textMuted, padding: theme.spacing.lg }}>
            Only the {noun === 'event' ? 'organiser' : 'owner'} can archive or delete this {noun}.
          </Text>
        )}
      </BottomSheet>
      <ConfirmDialog
        visible={confirming !== null}
        title={`Delete "${confirming?.name}"?`}
        message={`This deletes the ${confirming?.type === 'event' ? 'event, the lists inside it' : 'list'} and all their items for everyone. It can't be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setConfirming(null)}
        onConfirm={() => {
          const id = confirming!._id;
          setConfirming(null);
          run(() => deleteList(id).unwrap());
        }}
      />
    </>
  );
};
