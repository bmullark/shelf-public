import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDraggable } from '@dnd-kit/core';
import { CalendarDays, ChevronDown, ChevronRight, ListChecks, Lock, ShoppingCart } from 'lucide-react';
import { subListProgressLabel, type SubListSummary, type Task } from '@indy-kitty/shared';
import { ListProgressBar, SubListItems } from '../SubLists';
import { cx } from '../ui';
import styles from './ProjectBoard.module.css';

const ICONS = { shopping: ShoppingCart, event: CalendarDays } as const;

export const ListCardHead = ({ task, list, open }: { task: Task; list: SubListSummary; open?: boolean }) => {
  const Icon = task.isPrivate ? Lock : ICONS[list.type as keyof typeof ICONS] ?? ListChecks;
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <>
      <span className={styles.listCardTitleRow}>
        <Icon size={14} className={styles.listCardIcon} aria-hidden />
        <span className={styles.cardTitle}>{list.name}</span>
        <span className={styles.listCardProgress}>{subListProgressLabel(list)}</span>
        {list.type !== 'event' && <Chevron size={14} className={styles.listCardChevron} aria-hidden />}
      </span>
      {list.total > 0 && <ListProgressBar done={list.done} total={list.total} />}
    </>
  );
};

/**
 * A row that opens a list, on the board: its name and progress. Click to expand its items
 * (tick, add, open the list); drag to another column like any card. An event opens its page.
 */
export const BoardListCard = ({ task, list }: { task: Task; list: SubListSummary }) => {
  const [open, setOpen] = useState(false);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: task._id, data: { task } });
  const drag = { ...attributes, ...listeners, role: undefined, tabIndex: undefined };

  return (
    <li ref={setNodeRef} className={cx(styles.card, isDragging && styles.cardDragging)}>
      {list.type === 'event' ? (
        <Link to={`/lists/${list._id}`} className={styles.cardLink} draggable={false} aria-label={`Event: ${list.name}`} {...drag}>
          <ListCardHead task={task} list={list} />
        </Link>
      ) : (
        <div className={cx(styles.cardLink, styles.listCard)}>
          <button
            type="button"
            className={styles.listCardHead}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={`List: ${list.name}, ${subListProgressLabel(list)}`}
            {...drag}
          >
            <ListCardHead task={task} list={list} open={open} />
          </button>
          {open && <SubListItems list={list} />}
        </div>
      )}
    </li>
  );
};
