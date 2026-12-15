import { Link } from 'react-router-dom';
import { Dumbbell } from 'lucide-react';
import type { Task } from '@indy-kitty/shared';
import styles from './WorkoutProgramme.module.css';

/** One session of a programme: its number, name, description and exercise count; opens the session. */
export const SessionCard = ({ session, number }: { session: Task; number: number }) => {
  const exercises = session.metadata?.workout?.totalExercises;
  return (
    <li>
      <Link to={`/workouts/day/${session._id}`} className={styles.session}>
        <span className={styles.number} aria-hidden>{number}</span>
        <span className={styles.body}>
          <span className={styles.title}>{session.title}</span>
          {session.description && <span className={styles.description}>{session.description}</span>}
          {exercises ? (
            <span className={styles.meta}>
              <Dumbbell size={12} aria-hidden /> {exercises} {exercises === 1 ? 'exercise' : 'exercises'}
            </span>
          ) : null}
        </span>
      </Link>
    </li>
  );
};
