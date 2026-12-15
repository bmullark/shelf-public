import { circleProgressLabel, circleProgressRatio, intentionLabel, type CircleListView, type CircleWeekView } from '@indy-kitty/shared';
import { Card, cx } from '../../components/ui';
import { CircleBar, circleStyles } from '../../components/circle';
import { ItemList } from './DaySection';

/** Their weekly intentions as bars. Labels stay private at progress detail. */
export const WeekSection = ({ week }: { week: CircleWeekView }) =>
  week.intentions.length ? (
    <Card title="This week">
      <ul className={circleStyles.items}>
        {week.intentions.map((intention, i) => (
          <li key={intention._id} className={cx(circleStyles.item, circleStyles.stacked)}>
            <span>
              {intentionLabel(intention, i)}
              {intention.met ? ' ✓' : ''}
            </span>
            <CircleBar ratio={intention.target ? intention.done / intention.target : 0} complete={intention.met} label={intentionLabel(intention, i)} />
          </li>
        ))}
      </ul>
    </Card>
  ) : null;

/** A list they share with you: name, progress and, at titles detail, its items. Read-only. */
export const ListSection = ({ list }: { list: CircleListView }) => (
  <Card title={list.name}>
    <CircleBar ratio={circleProgressRatio(list.progress)} complete={list.progress.total > 0 && list.progress.done === list.progress.total} label={circleProgressLabel(list.progress)} />
    <p className={circleStyles.meta}>{circleProgressLabel(list.progress)}</p>
    <ItemList items={list.items} />
  </Card>
);
