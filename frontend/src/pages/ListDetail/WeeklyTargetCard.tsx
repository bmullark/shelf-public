import { Target } from 'lucide-react';
import { useGetListQuotaStatusQuery, type List } from '@indy-kitty/shared';
import { Card } from '../../components/ui';
import { ListProgressBar } from '../../components/SubLists';
import styles from './ListDetail.module.css';

/** A hobby's weekly target: "2 of 3 this week", with a bar. Counts sessions on it and the lists it opens. */
export const WeeklyTargetCard = ({ list }: { list: List }) => {
  const { data } = useGetListQuotaStatusQuery(undefined, { skip: !list.settings?.weeklyQuota });
  const item = data?.items.find((i) => i.list._id === list._id);
  if (!item) return null;
  const { completedThisWeek: done, quota, remaining } = item;
  return (
    <Card>
      <div className={styles.target}>
        <Target size={20} className={styles.menuIcon} aria-hidden />
        <div className={styles.titleBlock}>
          <span className={styles.targetTitle}>
            {Math.min(done, quota)} of {quota} this week
          </span>
          <ListProgressBar done={Math.min(done, quota)} total={quota} />
          <span className={styles.menuMeta}>{remaining > 0 ? `${remaining} to go` : 'Target met for the week'}</span>
        </div>
      </div>
    </Card>
  );
};
