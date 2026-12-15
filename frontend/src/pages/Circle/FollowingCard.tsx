import { Link } from 'react-router-dom';
import { circleProgressLabel, useSetCircleFollowStatusMutation, type CircleFollowing } from '@indy-kitty/shared';
import { Button, Card, confirmDialog, uiStyles } from '../../components/ui';
import { circleStyles } from '../../components/circle';
import styles from './Circle.module.css';

const FollowingRow = ({ entry }: { entry: CircleFollowing }) => {
  const [setStatus] = useSetCircleFollowStatusMutation();
  const all = (action: 'accept' | 'decline' | 'mute') => entry.follows.forEach((f) => setStatus({ id: f._id, action }));

  const stop = async () => {
    const ok = await confirmDialog({ title: `Stop following ${entry.person.name}?`, message: 'They won’t be told.', confirmLabel: 'Stop following', destructive: true });
    if (ok) all('decline');
  };

  return (
    <li className={circleStyles.item}>
      <Link to={`/circle/${entry.person._id}`} className={styles.person}>
        <span className={styles.shareTitle}>{entry.person.name}</span>
        <span className={circleStyles.meta}>
          {entry.day.sharesDay ? circleProgressLabel(entry.day.progress) : 'Shares their week or lists'}
          {entry.muted ? ' · muted' : ''}
        </span>
      </Link>
      <span className={circleStyles.actions}>
        <Button size="sm" variant="ghost" onClick={() => all(entry.muted ? 'accept' : 'mute')}>
          {entry.muted ? 'Unmute' : 'Mute'}
        </Button>
        <Button size="sm" variant="ghost" onClick={stop}>
          Stop following
        </Button>
      </span>
    </li>
  );
};

/** People whose day you follow. Muting or stopping is private: they aren't told. */
export const FollowingCard = ({ following }: { following: CircleFollowing[] }) => (
  <Card title="Following">
    {following.length === 0 ? (
      <p className={uiStyles.muted}>When someone shares with you and you follow, they show here and on Overview.</p>
    ) : (
      <ul className={circleStyles.items}>
        {following.map((entry) => (
          <FollowingRow key={entry.person._id} entry={entry} />
        ))}
      </ul>
    )}
  </Card>
);
