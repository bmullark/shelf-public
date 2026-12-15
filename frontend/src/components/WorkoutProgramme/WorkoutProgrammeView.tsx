import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { canEditProgramme, type List, type Task, type User } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { selectIsCoach } from '../../features/auth/authSlice';
import { BackLink, PageHeader, buttonClass } from '../ui';
import { ListDescription } from '../ListDescription';
import { SessionCard } from './SessionCard';
import styles from './WorkoutProgramme.module.css';

const ownerOf = (list: List) => (typeof list.owner === 'object' ? (list.owner as User) : null);

/** A workout list's page: its sessions as numbered cards (each opens the session), who set it, and editing for coaches. */
export const WorkoutProgrammeView = ({ list, tasks }: { list: List; tasks: Task[] }) => {
  const me = useSelector((s: RootState) => s.auth.user?._id);
  const isCoach = useSelector(selectIsCoach);
  const coach = list.assignment?.trainerClient && ownerOf(list)?._id !== me ? ownerOf(list)?.name : null;
  const sessions = tasks.filter((t) => !t.parent);
  const plural = sessions.length === 1 ? 'session' : 'sessions';

  return (
    <div className={styles.page}>
      <BackLink fallback="/workouts" fallbackLabel="Workouts" className={styles.back} />
      <PageHeader
        eyebrow={coach ? `Programme from ${coach}` : 'Programme'}
        title={list.name}
        subtitle={`${sessions.length} ${plural}`}
        actions={
          isCoach && canEditProgramme(list, me) ? (
            <Link to={`/programmes/${list._id}`} className={buttonClass({ variant: 'secondary', size: 'sm' })}>
              Edit programme
            </Link>
          ) : null
        }
      />
      <ListDescription description={list.description} />
      {sessions.length === 0 ? (
        <p className={styles.empty}>No sessions yet. Add them in the app’s workout builder.</p>
      ) : (
        <ol className={styles.sessions}>
          {sessions.map((s, i) => (
            <SessionCard key={s._id} session={s} number={i + 1} />
          ))}
        </ol>
      )}
    </div>
  );
};
