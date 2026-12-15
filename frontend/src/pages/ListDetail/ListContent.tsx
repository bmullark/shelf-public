import { boardStateOf, linkedCountsByEvent, partitionListTasks, type List, type NoteCounts, type Task } from '@indy-kitty/shared';
import { ListEvents } from '../../components/Events/ListEvents';
import { NotesSection } from '../../components/notes';
import { ProjectBoard, ProjectSummary } from '../../components/ProjectBoard';
import { FilterChips } from '../../components/ui';
import { ListTaskSections } from './ListTaskSections';
import type { ListLayout } from './useListLayout';
import { useRoomGroups } from './useRoomGroups';
import { WeeklyTargetCard } from './WeeklyTargetCard';
import styles from './ListDetail.module.css';

interface ListContentProps {
  list: List;
  tasks: Task[];
  noteCounts: NoteCounts;
  layout: ListLayout | null;
  onLayout: (layout: ListLayout) => void;
  onAddItem: () => void;
}

/** A list's body: notes, recurring events, then its items and the lists inside it, as a board or by state. */
export const ListContent = ({ list, tasks, noteCounts, layout, onLayout, onAddItem }: ListContentProps) => {
  const { events, incomplete } = partitionListTasks(tasks);
  const open = incomplete.filter((t) => boardStateOf(t) !== 'done');
  const done = tasks.filter((t) => !t.eventSchedule && boardStateOf(t) === 'done');
  const rooms = useRoomGroups(tasks, open);

  return (
    <>
      {list.settings?.weeklyQuota ? <WeeklyTargetCard list={list} /> : null}
      <NotesSection list={list} hideAdd />
      <ListEvents events={events} linkedCounts={linkedCountsByEvent(tasks)} />
      {list.type === 'project' && <ProjectSummary tasks={tasks} />}
      {layout && (
        <div className={styles.layoutToggle}>
          <FilterChips label="Layout" options={['list', 'board']} value={layout} showAll={false} onChange={(v) => v && onLayout(v as ListLayout)} />
        </div>
      )}
      {layout === 'board' ? (
        <ProjectBoard tasks={tasks} noteCounts={noteCounts} onAdd={onAddItem} />
      ) : (
        <ListTaskSections todo={open} done={done} noteCounts={noteCounts} groups={rooms ?? undefined} />
      )}
    </>
  );
};
