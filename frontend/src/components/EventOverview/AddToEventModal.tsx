import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, CheckSquare, ListChecks, StickyNote, UserPlus } from 'lucide-react';
import { Modal } from '../ui';
import { useEventOverview } from './EventOverviewContext';
import { useNoteForm } from '../notes';
import styles from './EventOverview.module.css';

interface Option {
  title: string;
  subtitle: string;
  icon: ReactNode;
  onSelect: () => void;
}

/** The event's "Add" menu: a task, a note, a list (its kind and who sees it are on the list form), an event
 *  inside it, or (admins) people. */
export const AddToEventModal = () => {
  const navigate = useNavigate();
  const { event, isAdmin, dialog, open, close } = useEventOverview();
  const { openNote } = useNoteForm();

  const options: Option[] = [
    { title: 'Task', subtitle: 'Something to get done, once or on repeat', icon: <CheckSquare size={20} />, onSelect: () => open({ kind: 'task', recurrence: null }) },
    {
      title: 'Note',
      subtitle: 'Info for everyone, or a note to self, like the weather forecast',
      icon: <StickyNote size={20} />,
      onSelect: () => {
        close();
        openNote({ list: event });
      },
    },
    { title: 'List', subtitle: 'Shopping, who brings what, packing, a guest list', icon: <ListChecks size={20} />, onSelect: () => open({ kind: 'newList' }) },
    {
      title: 'Event',
      subtitle: 'Part of this one, like the rehearsal dinner',
      icon: <CalendarPlus size={20} />,
      onSelect: () => {
        close();
        navigate(`/events/new?listId=${event._id}`);
      },
    },
    ...(isAdmin
      ? [{ title: 'People', subtitle: 'Invite people from your contacts and groups', icon: <UserPlus size={20} />, onSelect: () => open({ kind: 'people' }) }]
      : []),
  ];

  return (
    <Modal open={dialog.kind === 'add'} onClose={close} title={`Add to ${event.name}`} size="sm">
      <div className={styles.menu}>
        {options.map((o) => (
          <button key={o.title} type="button" className={styles.menuItem} onClick={o.onSelect}>
            <span className={styles.rowIcon} aria-hidden>{o.icon}</span>
            <span className={styles.rowBody}>
              <span>{o.title}</span>
              <span className={styles.rowMeta}>{o.subtitle}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
};
