import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { eventWhenLabel, pendingInvitations, useSetEventAttendanceMutation, type AttendanceStatus, type List } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { Button, Card, ConfirmDialog, uiStyles } from '../../components/ui';
import styles from './Lists.module.css';

type Reply = Exclude<AttendanceStatus, 'invited'>;

/** Events you've been invited to: answer here, or open the event first. */
export const EventInvitations = ({ lists }: { lists: List[] }) => {
  const myId = useSelector((state: RootState) => state.auth.user?._id);
  const [setAttendance, { isLoading }] = useSetEventAttendanceMutation();
  const [declining, setDeclining] = useState<List | null>(null);
  const invites = pendingInvitations(lists, myId);
  if (invites.length === 0) return null;

  const reply = (listId: string, status: Reply) =>
    setAttendance({ listId, status }).unwrap().catch(() => undefined).finally(() => setDeclining(null));

  return (
    <Card title={invites.length === 1 ? 'Invitation' : `Invitations (${invites.length})`} className={styles.invitations}>
      <ul className={styles.inviteList}>
        {invites.map((event) => (
          <li key={event._id} className={styles.invite}>
            <Link to={`/lists/${event._id}`} className={styles.inviteName}>
              {event.name}
              <span className={uiStyles.muted}>{eventWhenLabel(event) ?? 'No date yet'}</span>
            </Link>
            <div className={styles.inviteActions}>
              <Button size="sm" disabled={isLoading} onClick={() => reply(event._id, 'going')}>Going</Button>
              <Button size="sm" variant="secondary" disabled={isLoading} onClick={() => reply(event._id, 'maybe')}>Maybe</Button>
              <Button size="sm" variant="ghost" disabled={isLoading} onClick={() => setDeclining(event)}>Can’t go</Button>
            </div>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        open={Boolean(declining)}
        title={`Can’t go to ${declining?.name ?? 'this event'}?`}
        confirmLabel="Can’t go"
        busy={isLoading}
        onConfirm={() => declining && reply(declining._id, 'declined')}
        onClose={() => setDeclining(null)}
      >
        You’ll be taken off this event and its shared lists, and won’t get its updates.
      </ConfirmDialog>
    </Card>
  );
};
