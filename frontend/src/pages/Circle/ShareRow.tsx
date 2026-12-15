import {
  CIRCLE_DETAIL_OPTIONS,
  circleCelebrateLabel,
  endOfToday,
  isPausedNow,
  shareAudienceName,
  shareFollowerSummary,
  shareSubjectLabel,
  useDeleteCircleShareMutation,
  useUpdateCircleShareMutation,
  type CircleShareSummary,
} from '@indy-kitty/shared';
import { Badge, Button, Checkbox, ChipGroup, confirmDialog } from '../../components/ui';
import { circleStyles } from '../../components/circle';
import styles from './Circle.module.css';

/** One thing I share: who sees it, how much, celebrations, pause for today, stop. */
export const ShareRow = ({ share }: { share: CircleShareSummary }) => {
  const [update] = useUpdateCircleShareMutation();
  const [remove] = useDeleteCircleShareMutation();
  const paused = isPausedNow(share.pausedUntil);
  const audience = shareAudienceName(share);

  const stop = async () => {
    const ok = await confirmDialog({ title: `Stop sharing with ${audience}?`, message: 'They lose access straight away.', confirmLabel: 'Stop sharing', destructive: true });
    if (ok) remove(share._id);
  };

  return (
    <li className={styles.share}>
      <div className={styles.shareHead}>
        <span className={styles.shareTitle}>
          {shareSubjectLabel(share.subject, share.list)} · {audience}
        </span>
        {paused && <Badge tone="warning">Paused today</Badge>}
      </div>
      <span className={circleStyles.meta}>{shareFollowerSummary(share)}</span>
      <ChipGroup label="How much they see" options={CIRCLE_DETAIL_OPTIONS} value={share.detail} onChange={(detail) => update({ id: share._id, detail })} />
      <Checkbox label={circleCelebrateLabel(share.subject)} checked={share.celebrate} onChange={(e) => update({ id: share._id, celebrate: e.target.checked })} />
      <div className={circleStyles.actions}>
        <Button size="sm" variant="secondary" onClick={() => update({ id: share._id, pausedUntil: paused ? null : endOfToday() })}>
          {paused ? 'Resume' : 'Pause today'}
        </Button>
        <Button size="sm" variant="ghost" onClick={stop}>
          Stop sharing
        </Button>
      </div>
    </li>
  );
};
