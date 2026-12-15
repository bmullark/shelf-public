import { useState } from 'react';
import { Users } from 'lucide-react';
import { useAddEventPeopleMutation, useGetContactsQuery, useGetGroupsQuery } from '@indy-kitty/shared';
import { Button, Checkbox, Modal, uiStyles } from '../ui';
import { useEventOverview } from './EventOverviewContext';
import styles from './EventOverview.module.css';

/** Invite contacts one by one, or a whole group at once. Each gets an invitation to accept. */
export const AddPeopleModal = () => {
  const { event, people, dialog, close } = useEventOverview();
  const isOpen = dialog.kind === 'people';
  const { data: contactsData } = useGetContactsQuery(undefined, { skip: !isOpen });
  const { data: groupsData } = useGetGroupsQuery(undefined, { skip: !isOpen });
  const [addPeople, { isLoading }] = useAddEventPeopleMutation();
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<string | null>(null);

  const onEvent = new Set(people.filter((p) => p.status !== 'declined').map((p) => p.id));
  const contacts = (contactsData?.contacts ?? []).filter((c) => !onEvent.has(c._id));
  const groups = groupsData?.groups ?? [];

  const done = () => {
    setPicked(new Set());
    setMessage(null);
    close();
  };

  const invite = async (body: { userIds?: string[]; groupId?: string }) => {
    setMessage(null);
    try {
      const { added } = await addPeople({ listId: event._id, ...body }).unwrap();
      if (added === 0) setMessage('Everyone in that group is already on the event.');
      else done();
    } catch {
      setMessage('Couldn’t add people. Please try again.');
    }
  };

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Modal
      open={isOpen}
      onClose={done}
      title="Add people"
      footer={
        <Button disabled={picked.size === 0} loading={isLoading} onClick={() => invite({ userIds: [...picked] })}>
          {picked.size > 0 ? `Invite ${picked.size}` : 'Invite'}
        </Button>
      }
    >
      <div className={styles.scroll}>
        {groups.length > 0 && <p className={styles.label}>Invite a group</p>}
        <div className={styles.menu}>
          {groups.map((g) => (
            <button key={g._id} type="button" className={styles.menuItem} onClick={() => invite({ groupId: g._id })}>
              <Users size={18} className={styles.rowIcon} aria-hidden />
              <span className={styles.rowBody}>
                <span>{g.name}</span>
                <span className={styles.rowMeta}>Invite everyone in this group</span>
              </span>
            </button>
          ))}
        </div>
        <p className={styles.label}>Contacts</p>
        {contacts.length === 0 && <p className={uiStyles.muted}>Everyone in your contacts is already here.</p>}
        {contacts.map((c) => (
          <Checkbox key={c._id} label={c.name} checked={picked.has(c._id)} onChange={() => toggle(c._id)} />
        ))}
      </div>
      {message && <p className={uiStyles.error}>{message}</p>}
    </Modal>
  );
};
