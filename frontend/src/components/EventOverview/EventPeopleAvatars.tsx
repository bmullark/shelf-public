import { Users } from 'lucide-react';
import { UserAvatar } from '../UserAvatar';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

const SHOWN = 5;

/** Who's on the event: its group's name in a pill when it belongs to a group, otherwise
 *  overlapping initials. Click for the people and their replies. */
export const EventPeopleAvatars = () => {
  const { event, people, open } = useEventOverview();
  const groupName = typeof event.group === 'object' ? event.group?.name : undefined;
  const attending = people.filter((p) => p.status !== 'declined');
  const extra = attending.length - SHOWN;
  return (
    <button type="button" className={styles.avatars} onClick={() => open({ kind: 'peopleList' })} aria-label="People on the event">
      {groupName ? (
        <span className={styles.groupPill}>
          <Users size={14} aria-hidden /> {groupName}
        </span>
      ) : (
        <>
          <span className={styles.avatarStack}>
            {attending.slice(0, SHOWN).map((p) => p.user && <UserAvatar key={p.id} user={p.user} size="small" />)}
          </span>
          {extra > 0 && <span>+{extra}</span>}
        </>
      )}
    </button>
  );
};
