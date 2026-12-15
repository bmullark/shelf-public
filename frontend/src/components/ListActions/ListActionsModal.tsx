import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { isFinishedEvent, useArchiveListMutation, useDeleteListMutation, type List } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { Button, ConfirmDialog, Modal, buttonClass } from '../ui';
import styles from './ListActionsModal.module.css';

type ActionList = Pick<List, '_id' | 'name' | 'type' | 'owner' | 'archivedAt' | 'deadline' | 'endsAt'>;

const ownerId = (list: ActionList) => (typeof list.owner === 'string' ? list.owner : list.owner?._id);

interface ListActionsModalProps {
  /** The list acted on; null hides the dialog. */
  list: ActionList | null;
  onClose: () => void;
  /** After a successful archive, restore or delete (e.g. leave the list's page). */
  onDone?: () => void;
}

/**
 * Archive a list or event (or restore it, from the archive), or delete it for good.
 * Owner only. A past event can't be restored: it would be archived again straight away.
 */
export const ListActionsModal = ({ list, onClose, onDone }: ListActionsModalProps) => {
  const myId = useSelector((s: RootState) => s.auth.user?._id);
  const [archiveList, { isLoading: archiving }] = useArchiveListMutation();
  const [deleteList, { isLoading: deleting }] = useDeleteListMutation();
  const [confirming, setConfirming] = useState<ActionList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isOwner = Boolean(list && ownerId(list) === myId);
  const noun = list?.type === 'event' ? 'event' : 'list';
  const canRestore = Boolean(list?.archivedAt) && !isFinishedEvent(list!);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      onClose();
      onDone?.();
    } catch {
      setError('Something went wrong. Please try again.');
    }
  };

  return (
    <>
      <Modal open={Boolean(list) && !confirming} onClose={onClose} title={list?.name} size="sm">
        {list && !list.archivedAt && (
          <Link className={buttonClass({ variant: 'soft' })} to={`/circle?share=&list=${list._id}`} onClick={onClose}>
            Share progress with my circle
          </Link>
        )}
        {isOwner ? (
          <div className={styles.actions}>
            {!list?.archivedAt && (
              <Button variant="secondary" loading={archiving} onClick={() => run(() => archiveList({ id: list!._id }).unwrap())}>
                Archive
              </Button>
            )}
            {canRestore && (
              <Button variant="secondary" loading={archiving} onClick={() => run(() => archiveList({ id: list!._id, archived: false }).unwrap())}>
                Restore
              </Button>
            )}
            <Button variant="danger" onClick={() => setConfirming(list)}>
              Delete
            </Button>
            <p className={styles.hint}>
              {list?.archivedAt
                ? canRestore
                  ? 'Restore puts it back in your Lists.'
                  : 'Past events stay here and in the calendar.'
                : `Archiving hides the ${noun}. Find it again in Archive${noun === 'event' ? ' or the calendar' : ''}.`}
            </p>
            {error && <p className={styles.error}>{error}</p>}
          </div>
        ) : (
          <p className={styles.hint}>
            Only the {noun === 'event' ? 'organiser' : 'owner'} can archive or delete this {noun}.
          </p>
        )}
      </Modal>
      <ConfirmDialog
        open={confirming !== null}
        title={`Delete "${confirming?.name}"?`}
        confirmLabel="Delete"
        busy={deleting}
        onClose={() => setConfirming(null)}
        onConfirm={() => {
          const id = confirming!._id;
          setConfirming(null);
          run(() => deleteList(id).unwrap());
        }}
      >
        This deletes the {confirming?.type === 'event' ? 'event, the lists inside it' : 'list'} and all their items for everyone.
        It can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
};
