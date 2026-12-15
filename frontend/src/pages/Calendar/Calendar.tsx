import { Link, useNavigate } from 'react-router-dom';
import { CalendarView } from '../../components/Calendar';
import styles from './Calendar.module.css';

export const Calendar = () => {
  const navigate = useNavigate();

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <Link to="/events/new" className={styles.newEvent}>
          + New event
        </Link>
      </div>
      <CalendarView
        onOpenList={(listId) => navigate(`/lists/${listId}`)}
        onOpenTask={(taskId) => navigate(`/tasks/${taskId}`)}
        onOpenEvent={(eventId) => navigate(`/events/${eventId}`)}
        onNewEvent={(day) => navigate(`/events/new?date=${day}`)}
      />
    </div>
  );
};
