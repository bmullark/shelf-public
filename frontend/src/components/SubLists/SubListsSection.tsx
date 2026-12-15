import type { ReactNode } from 'react';
import type { SubListSummary, Task } from '@indy-kitty/shared';
import { Card } from '../ui';
import { SubListCard } from './SubListCard';
import styles from './SubLists.module.css';

interface SubListsSectionProps {
  /** "Lists" by default; "Events" for event sub-lists. Shown with the count. */
  title?: string;
  lists: { task: Pick<Task, '_id' | 'isPrivate'>; list: SubListSummary }[];
  /** Above the cards, e.g. an event's guest list panel. */
  children?: ReactNode;
}

/** "Lists (n)", then each list inside this one as a collapsible card. */
export const SubListsSection = ({ title = 'Lists', lists, children }: SubListsSectionProps) => {
  if (lists.length === 0 && !children) return null;
  return (
    <Card title={`${title} (${lists.length})`}>
      {children}
      <ul className={styles.list}>
        {lists.map(({ task, list }) => (
          <SubListCard key={task._id} list={list} isPrivate={task.isPrivate} />
        ))}
      </ul>
    </Card>
  );
};
