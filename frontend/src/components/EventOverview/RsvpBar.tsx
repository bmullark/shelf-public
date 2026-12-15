import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ATTENDANCE_LABELS, useSetEventAttendanceMutation, type AttendanceStatus } from '@indy-kitty/shared';
import { Card, Chip, ConfirmDialog, uiStyles } from '../ui';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

type Reply = Exclude<AttendanceStatus, 'invited'>;
const REPLIES: Reply[] = ['going', 'maybe', 'declined'];

/** Your reply to the event. Hidden for the organiser. */
export const RsvpBar = () => {
  const navigate = useNavigate();
  const { event, me, dialog, open, close } = useEventOverview();
  const [setAttendance, { isLoading }] = useSetEventAttendanceMutation();
  const [error, setError] = useState<string | null>(null);
  if (!me || me.isOrganiser) return null;

  const reply = async (status: Reply) => {
    setError(null);
    try {
      const res = await setAttendance({ listId: event._id, status }).unwrap();
      close();
      if (res.left) navigate('/lists');
    } catch {
      setError('Couldn’t save your reply. Please try again.');
    }
  };

  return (
    <Card title={me.status === 'invited' ? 'You’re invited. Are you going?' : 'Your reply'}>
      <div className={styles.replies}>
        {REPLIES.map((status) => (
          <Chip
            key={status}
            selected={me.status === status}
            disabled={isLoading}
            onClick={() => (status === 'declined' ? open({ kind: 'decline' }) : reply(status))}
          >
            {ATTENDANCE_LABELS[status]}
          </Chip>
        ))}
      </div>
      {error && <p className={uiStyles.error}>{error}</p>}
      <ConfirmDialog
        open={dialog.kind === 'decline'}
        title="Can’t go?"
        confirmLabel="Can’t go"
        busy={isLoading}
        onConfirm={() => reply('declined')}
        onClose={close}
      >
        You’ll be taken off this event and its shared lists, and won’t get its updates.
      </ConfirmDialog>
    </Card>
  );
};
