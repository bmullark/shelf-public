import { useSearchParams } from 'react-router-dom';
import { useGetCircleQuery } from '@indy-kitty/shared';
import { Button, Card, ErrorState, LoadingState, PageHeader, uiStyles } from '../../components/ui';
import { InvitationRow, MomentList, circleStyles } from '../../components/circle';
import { FollowingCard } from './FollowingCard';
import { PreferencesCard } from './PreferencesCard';
import { ShareModal } from './ShareModal';
import { ShareRow } from './ShareRow';
import styles from './Circle.module.css';

/** Your circle: celebrations, invitations, who you follow, what you share and what you receive (docs/features/circle.md). */
export const Circle = () => {
  const date = new Date().toISOString().slice(0, 10);
  const { data, isLoading, isError } = useGetCircleQuery({ date });
  const [params, setParams] = useSearchParams();
  const sharing = params.has('share');
  const openShare = () => setParams({ share: '' });
  const closeShare = () => setParams({});

  return (
    <div className={uiStyles.page}>
      <PageHeader
        eyebrow="People"
        title="Circle"
        subtitle="Share how your day is going and cheer each other on"
        actions={<Button onClick={openShare}>Share…</Button>}
      />
      {isLoading && <LoadingState />}
      {isError && <ErrorState message="Couldn’t load your circle." />}
      {data && (
        <div className={styles.grid}>
          <div className={circleStyles.sections}>
            {(data.moments.length > 0 || data.invitations.length > 0) && (
              <Card title="New">
                <MomentList moments={data.moments} />
                {data.invitations.length > 0 && (
                  <ul className={circleStyles.items}>
                    {data.invitations.map((invite) => (
                      <InvitationRow key={invite._id} invite={invite} />
                    ))}
                  </ul>
                )}
              </Card>
            )}
            <FollowingCard following={data.following} />
            <Card title="What I share">
              {data.shares.length === 0 ? (
                <>
                  <p className={uiStyles.muted}>Share your day, your week’s goals or a list. Nobody sees anything until they follow. Progress only by default.</p>
                  <Button variant="secondary" onClick={openShare}>
                    Share with my circle…
                  </Button>
                </>
              ) : (
                <ul className={styles.shares}>
                  {data.shares.map((share) => (
                    <ShareRow key={share._id} share={share} />
                  ))}
                </ul>
              )}
            </Card>
          </div>
          <PreferencesCard preferences={data.preferences} />
        </div>
      )}
      <ShareModal open={sharing} onClose={closeShare} initialList={params.get('list')} />
    </div>
  );
};
