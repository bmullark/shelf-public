import { guestStatus, GUEST_STATUS_LABEL, type Task } from '@indy-kitty/shared';
import styles from './GuestList.module.css';

const STATUS_CLASS = { yes: styles.statusYes, no: styles.statusNo, pending: styles.statusPending };

/** One guest: name, their party, reply, and (if coming) day-after and dietary needs. */
export const GuestRow = ({ guest }: { guest: Task }) => {
  const status = guestStatus(guest);
  const party = guest.rsvp?.party;
  const coming = status === 'yes';
  const dietary = coming ? guest.rsvp?.dietary?.trim() : '';

  return (
    <li className={styles.row}>
      <div className={styles.who}>
        <span className={styles.name}>{guest.title}</span>
        {party && party !== guest.title && <span className={styles.party}>{party}</span>}
        {(dietary || (coming && guest.rsvp?.dayAfter)) && (
          <span className={styles.tags}>
            {coming && guest.rsvp?.dayAfter && <span className={styles.tag}>Day after</span>}
            {dietary && <span className={`${styles.tag} ${styles.tagDietary}`}>{dietary}</span>}
          </span>
        )}
      </div>
      <span className={`${styles.status} ${STATUS_CLASS[status]}`}>{GUEST_STATUS_LABEL[status]}</span>
    </li>
  );
};
