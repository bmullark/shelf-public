import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronDown, ChevronRight, FolderKanban, ListChecks, Lock, ShoppingCart } from 'lucide-react';
import { subListProgressLabel, type SubListSummary } from '@indy-kitty/shared';
import { SubListItems } from './SubListItems';
import { ListProgressBar } from './ListProgressBar';
import styles from './SubLists.module.css';

const ICONS = { shopping: ShoppingCart, project: FolderKanban, event: CalendarDays } as const;

const Head = ({ list, isPrivate, open }: { list: SubListSummary; isPrivate?: boolean; open?: boolean }) => {
  const Icon = isPrivate ? Lock : ICONS[list.type as keyof typeof ICONS] ?? ListChecks;
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <>
      <Icon size={18} className={styles.icon} aria-hidden />
      <span className={styles.titleBlock}>
        <span className={styles.titleRow}>
          <span className={styles.title}>{list.name}</span>
          <span className={styles.progressLabel}>{subListProgressLabel(list)}{isPrivate ? ' · only you' : ''}</span>
        </span>
        {list.total > 0 && <ListProgressBar done={list.done} total={list.total} />}
      </span>
      <Chevron size={18} className={styles.muted} aria-hidden />
    </>
  );
};

/**
 * A list inside another, collapsed to its name and progress like a note card; click to see,
 * tick and add its items. An event inside a list opens its own page instead.
 */
export const SubListCard = ({ list, isPrivate }: { list: SubListSummary; isPrivate?: boolean }) => {
  const [open, setOpen] = useState(false);
  if (list.type === 'event') {
    return (
      <li className={styles.card}>
        <Link to={`/lists/${list._id}`} className={styles.head} aria-label={`Event: ${list.name}`}>
          <Head list={list} />
        </Link>
      </li>
    );
  }
  return (
    <li className={styles.card}>
      <button
        type="button"
        className={styles.head}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`List: ${list.name}, ${subListProgressLabel(list)}`}
      >
        <Head list={list} isPrivate={isPrivate} open={open} />
      </button>
      {open && <SubListItems list={list} />}
    </li>
  );
};
