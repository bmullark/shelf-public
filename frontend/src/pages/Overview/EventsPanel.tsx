import { Link } from 'react-router-dom';
import { eventTimeLabel } from '@indy-kitty/shared';
import { Card, uiStyles } from '../../components/ui';
import { ListDot } from '../../components/Shell/ListCategories';
import type { UpcomingEvent } from './overviewModel';
import styles from './Overview.module.css';

const dateLabel = (d: Date) => d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

/** Events in the next two months with who's coming. */
export const EventsPanel = ({ events }: { events: UpcomingEvent[] }) => (
  <Card title="Coming up" action={<Link to="/events/new" className={uiStyles.linkButton}>New event</Link>}>
    {events.length === 0 ? (
      <p className={uiStyles.muted}>Nothing planned in the next two months.</p>
    ) : (
      <ul className={styles.rows}>
        {events.map(({ list, start, going, invited }) => (
          <li key={list._id}>
            <Link to={`/lists/${list._id}`} className={styles.row}>
              <span className={styles.rowTop}>
                <span className={styles.rowName}>
                  <ListDot color={list.color} /> {list.name}
                </span>
                <span className={styles.rowMeta}>{dateLabel(start)}</span>
              </span>
              <span className={styles.rowMeta}>
                {eventTimeLabel(list)}
                {invited > 0 && ` · ${going}/${invited} going`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    )}
  </Card>
);
