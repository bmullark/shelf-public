import { invitationSubjectLabel, useSetCircleFollowStatusMutation, type CircleInvitation } from '@indy-kitty/shared';
import { Button } from '../ui';
import styles from './Circle.module.css';

/** "Sam wants to share how their day is going", with Follow / Not now. */
export const InvitationRow = ({ invite }: { invite: CircleInvitation }) => {
  const [setStatus] = useSetCircleFollowStatusMutation();
  return (
    <li className={styles.item}>
      <span className={styles.itemTitle}>
        {invite.owner.name} wants to share {invitationSubjectLabel(invite.subject, invite.list)}
      </span>
      <span className={styles.actions}>
        <Button size="sm" onClick={() => setStatus({ id: invite._id, action: 'accept' })}>
          Follow
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setStatus({ id: invite._id, action: 'decline' })}>
          Not now
        </Button>
      </span>
    </li>
  );
};
