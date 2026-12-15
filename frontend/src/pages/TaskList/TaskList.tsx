import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { filterTasks, listsOfTasks, sortTasks, useGetTasksQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../../app/hooks';
import { EmptyState, ErrorState, LoadingState, PageHeader, buttonClass, uiStyles } from '../../components/ui';
import { TaskFilters } from './TaskFilters';
import { TaskTable } from './TaskTable';
import { useTaskTableParams } from './useTaskTableParams';
import styles from './TaskTable.module.css';

/** /tasks — every task the user can see, as a filterable, sortable table. */
export const TaskList = () => {
  const { data, isLoading, error } = useGetTasksQuery();
  const userId = useAppSelector((s) => s.auth.user?._id);
  const { filters, sort, isFiltered, clearFilters } = useTaskTableParams();

  const all = useMemo(() => data?.tasks ?? [], [data]);
  const lists = useMemo(() => listsOfTasks(all), [all]);
  const rows = useMemo(() => sortTasks(filterTasks(all, filters, userId), sort), [all, filters, sort, userId]);

  const newTask = (
    <Link to="/tasks/new" className={buttonClass({ variant: 'primary' })}>
      + New task
    </Link>
  );

  if (isLoading) return <LoadingState />;
  if (error) return <ErrorState message="Couldn’t load your tasks." />;

  return (
    <div className={styles.page}>
      <PageHeader title="All tasks" subtitle={`${rows.length} of ${all.length}`} actions={newTask} />
      <TaskFilters lists={lists} />
      {rows.length > 0 ? (
        <TaskTable tasks={rows} />
      ) : (
        <EmptyState
          title={all.length ? 'No tasks match these filters' : 'No tasks yet'}
          action={
            isFiltered ? (
              <button type="button" className={uiStyles.linkButton} onClick={clearFilters}>
                Clear filters
              </button>
            ) : undefined
          }
        />
      )}
    </div>
  );
};

export default TaskList;
