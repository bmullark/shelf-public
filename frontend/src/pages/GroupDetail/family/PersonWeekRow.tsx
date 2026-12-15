import { useNavigate } from 'react-router-dom';
import { dayKey, type PersonSchedule } from '@indy-kitty/shared';
import { EventChip } from '../../../components/Calendar';
import { occurrenceChip } from '../../../components/Calendar/chipModel';
import { cx } from '../../../components/ui';
import { ScheduleTask } from './ScheduleTask';
import styles from './family.module.css';

interface Props {
  row: PersonSchedule;
  days: Date[];
  me: string;
  /** The viewer may add checks on this person's tasks (an admin looking at a non-admin, e.g. a parent at a child). */
  canCheck: boolean;
  /** Ids of tasks that already have a check on them. */
  checked: Set<string>;
}

const firstName = (name: string) => name.split(' ')[0];

/** One person's week: their name and regular jobs, then a cell per day. */
export const PersonWeekRow = ({ row, days, me, canCheck, checked }: Props) => {
  const navigate = useNavigate();
  const today = dayKey(new Date());
  const { person, routines } = row;

  return (
    <>
      <div className={styles.person}>
        <span>{person._id === me ? 'You' : firstName(person.name)}</span>
        {routines.length > 0 && (
          <span className={styles.routines} title={routines.map((r) => r.title).join(', ')}>
            {routines.length} regular {routines.length === 1 ? 'job' : 'jobs'}
          </span>
        )}
      </div>
      {days.map((d) => {
        const key = dayKey(d);
        const items = row.days[key];
        return (
          <div key={key} className={cx(styles.cell, key === today && styles.cellToday)}>
            {items?.occurrences.map((occ) => {
              const chip = occurrenceChip(occ);
              return <EventChip key={chip.id} label={chip.label} kind="event" color={chip.color} timeLabel={chip.timeLabel} onClick={() => navigate(`/events/${occ.event._id}`)} />;
            })}
            {items?.tasks.map((task) => (
              <ScheduleTask
                key={task._id}
                task={task}
                me={me}
                canAddCheck={canCheck && !task.checkOf && task.state !== 'done' && !checked.has(task._id)}
              />
            ))}
          </div>
        );
      })}
    </>
  );
};
