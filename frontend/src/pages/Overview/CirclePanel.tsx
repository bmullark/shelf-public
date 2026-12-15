import { Link } from 'react-router-dom';
import { circleProgressLabel, circleProgressRatio, useGetCircleQuery, type CircleFollowing } from '@indy-kitty/shared';
import { Card, uiStyles } from '../../components/ui';
import { CircleBar, InvitationRow, MomentList, circleStyles } from '../../components/circle';
import styles from './Overview.module.css';

const summary = ({ day }: CircleFollowing) => {
  if (day.sharesDay) return circleProgressLabel(day.progress);
  const parts = [day.week?.intentions.length ? 'their week' : null, day.lists.length ? `${day.lists.length} list${day.lists.length > 1 ? 's' : ''}` : null];
  return `Shares ${parts.filter(Boolean).join(' and ') || 'with you'}`;
};

/** The circle on Overview: celebrations, invitations, and how each person you follow is getting on (docs/features/circle.md). */
export const CirclePanel = ({ date }: { date: string }) => {
  const { data } = useGetCircleQuery({ date });
  if (!data) return null;
  const { following, invitations, moments, shares } = data;
  if (!following.length && !invitations.length && !shares.length) return null;

  return (
    <Card
      title="Circle"
      action={
        <Link to="/circle" className={uiStyles.linkButton}>
          Manage
        </Link>
      }
    >
      <MomentList moments={moments} />
      {invitations.length > 0 && (
        <ul className={circleStyles.items}>
          {invitations.map((invite) => (
            <InvitationRow key={invite._id} invite={invite} />
          ))}
        </ul>
      )}
      {following.length === 0 ? (
        <p className={uiStyles.muted}>
          Nobody you follow is sharing right now. <Link to="/circle?share=">Share your own day</Link>.
        </p>
      ) : (
        <ul className={styles.rows}>
          {following.map((f) => (
            <li key={f.person._id}>
              <Link to={`/circle/${f.person._id}`} className={styles.row}>
                <span className={styles.rowTop}>
                  <span className={styles.rowName}>{f.person.name}</span>
                  <span className={styles.rowMeta}>{f.muted ? 'muted' : ''}</span>
                </span>
                {f.day.sharesDay && <CircleBar ratio={circleProgressRatio(f.day.progress)} complete={f.day.progress.total > 0 && f.day.progress.done === f.day.progress.total} label={circleProgressLabel(f.day.progress)} />}
                <span className={styles.rowMeta}>{summary(f)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};
