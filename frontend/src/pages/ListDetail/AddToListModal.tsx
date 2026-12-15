import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, CheckSquare, ListChecks, StickyNote } from 'lucide-react';
import type { List } from '@indy-kitty/shared';
import { Modal } from '../../components/ui';
import { useNoteForm } from '../../components/notes';
import styles from './ListDetail.module.css';

/** Lists that hold events: a project's launch or check-ins, a hobby's lessons. */
const HAS_EVENTS: List['type'][] = ['hobby', 'project'];

interface AddToListModalProps {
  list: List;
  open: boolean;
  onClose: () => void;
  onAddItem: () => void;
  onAddList: () => void;
}

interface Option {
  title: string;
  subtitle: string;
  icon: ReactNode;
  onSelect: () => void;
}

/** A list's "+" menu, as on mobile and the event page: an item, a note, a list inside it, or (projects, hobbies) an event. */
export const AddToListModal = ({ list, open, onClose, onAddItem, onAddList }: AddToListModalProps) => {
  const navigate = useNavigate();
  const { openNote } = useNoteForm();
  const pick = (fn: () => void) => () => {
    onClose();
    fn();
  };

  const options: Option[] = [
    { title: 'Item', subtitle: 'Something to get done', icon: <CheckSquare size={20} />, onSelect: pick(onAddItem) },
    { title: 'Note', subtitle: 'Context or a reminder, private or for everyone on the list', icon: <StickyNote size={20} />, onSelect: pick(() => openNote({ list })) },
    { title: 'List', subtitle: 'A group of items inside this one, with its own progress', icon: <ListChecks size={20} />, onSelect: pick(onAddList) },
    ...(HAS_EVENTS.includes(list.type)
      ? [
          {
            title: 'Event',
            subtitle: list.type === 'hobby' ? 'A lesson or session that repeats' : 'A launch, a deadline or a regular check-in',
            icon: <CalendarPlus size={20} />,
            onSelect: pick(() => navigate(`/events/new?listId=${list._id}${list.type === 'hobby' ? '&recurring=true' : ''}`)),
          },
        ]
      : []),
  ];

  return (
    <Modal open={open} onClose={onClose} title={`Add to ${list.name}`} size="sm">
      <div className={styles.menu}>
        {options.map((o) => (
          <button key={o.title} type="button" className={styles.menuItem} onClick={o.onSelect}>
            <span className={styles.menuIcon} aria-hidden>{o.icon}</span>
            <span className={styles.menuBody}>
              <span>{o.title}</span>
              <span className={styles.menuMeta}>{o.subtitle}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
};
