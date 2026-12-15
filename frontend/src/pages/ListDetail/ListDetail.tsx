import { useParams } from 'react-router-dom';
import { useGetListQuery } from '@indy-kitty/shared';
import { EventOverview } from '../../components/EventOverview';
import { ListView } from './ListView';
import { WorkoutProgrammeView } from '../../components/WorkoutProgramme';
import styles from './ListDetail.module.css';

/** /lists/:id — an event gets its event overview, a workout its programme page; every other list the list view. */
export const ListDetail = () => {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useGetListQuery(id!);

  if (isLoading) return <div className={styles.loading}>Loading list...</div>;
  if (error || !data?.list) return <div className={styles.error}>Error loading list</div>;

  const { list, tasks = [], noteCounts = {} } = data;
  if (list.type === 'event') return <EventOverview event={list} tasks={tasks} noteCounts={noteCounts} />;
  if (list.type === 'workout') return <WorkoutProgrammeView list={list} tasks={tasks} />;
  return <ListView list={list} tasks={tasks} noteCounts={noteCounts} refetch={refetch} />;
};

export default ListDetail;
