import { ATTENDANCE_LABELS, attendanceSummary, useRemoveEventPersonMutation, useSetEventAdminMutation, type AttendanceStatus, type EventPerson } from '@indy-kitty/shared';
import { Badge, Button, ConfirmDialog, Modal, cx, uiStyles, type BadgeTone } from '../ui';
import { UserAvatar } from '../UserAvatar';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

// Going takes the theme's accent so it sits with the rest of the page in every look.
const TONE: Record<AttendanceStatus, BadgeTone> = { going: 'accent', maybe: 'warning', invited: 'neutral', declined: 'danger' };

const PersonRow = ({ person, manageable }: { person: EventPerson; manageable: boolean }) => {
  const { event, open } = useEventOverview();
  const [setAdmin, { isLoading }] = useSetEventAdminMutation();
  const role = person.isOrganiser ? 'Organiser' : person.isAdmin ? 'Admin' : null;
  return (
    <li className={cx(styles.row, person.status === 'declined' && styles.declined)}>
      {person.user && <UserAvatar user={person.user} size="small" />}
      <span className={styles.rowBody}>
        <span className={styles.rowTitle}>{person.user?.name ?? 'Someone'}</span>
        {role && <span className={styles.rowMeta}>{role}</span>}
      </span>
      <Badge tone={TONE[person.status]}>{ATTENDANCE_LABELS[person.status]}</Badge>
      {manageable && person.status !== 'declined' && (
        <Button
          variant="ghost"
          size="sm"
          loading={isLoading}
          title="Admins can edit the event, add people and add shared lists"
          onClick={() => setAdmin({ listId: event._id, userId: person.id, admin: !person.isAdmin })}
        >
          {person.isAdmin ? 'Remove admin' : 'Make admin'}
        </Button>
      )}
      {manageable && (
        <Button variant="ghost" size="sm" onClick={() => open({ kind: 'removePerson', personId: person.id })}>
          Remove
        </Button>
      )}
    </li>
  );
};

/** Everyone on the event with their reply, opened from the header's avatars. Admins
 *  manage them here; adding people is on the Add menu. */
export const EventPeopleModal = () => {
  const { event, people, me, isAdmin, dialog, open, close } = useEventOverview();
  const [removePerson, { isLoading: removing }] = useRemoveEventPersonMutation();
  const target = dialog.kind === 'removePerson' ? people.find((p) => p.id === dialog.personId) : undefined;

  const remove = async () => {
    if (!target) return;
    await removePerson({ listId: event._id, userId: target.id }).unwrap().catch(() => undefined);
    open({ kind: 'peopleList' });
  };

  return (
    <>
      <Modal open={dialog.kind === 'peopleList'} onClose={close} title="People" size="sm">
        <p className={uiStyles.muted}>{attendanceSummary(people)}</p>
        <ul className={styles.rows}>
          {people.map((p) => (
            <PersonRow key={p.id} person={p} manageable={isAdmin && !p.isOrganiser && p.id !== me?.id} />
          ))}
        </ul>
      </Modal>
      <ConfirmDialog
        open={Boolean(target)}
        title={`Remove ${target?.user?.name ?? 'this person'}?`}
        confirmLabel="Remove"
        busy={removing}
        onConfirm={remove}
        onClose={() => open({ kind: 'peopleList' })}
      >
        They’ll lose access to the event and its shared lists.
      </ConfirmDialog>
    </>
  );
};
