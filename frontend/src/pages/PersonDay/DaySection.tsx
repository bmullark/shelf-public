import { useState } from 'react';
import { Check, Circle, CircleDot } from 'lucide-react';
import {
  circleProgressLabel,
  circleProgressRatio,
  dayTargetKey,
  taskTargetKey,
  type CheerEmoji,
  type CircleDayItem,
  type PersonDayResponse,
} from '@indy-kitty/shared';
import { Card, cx } from '../../components/ui';
import { CheerButtons, CircleBar, circleStyles } from '../../components/circle';

type Cheer = (emoji: CheerEmoji, task?: string) => void;

const ItemRow = ({ item, myCheer, onCheer }: { item: CircleDayItem; myCheer?: CheerEmoji; onCheer?: Cheer }) => {
  const [open, setOpen] = useState(false);
  const done = item.status === 'done';
  const Icon = done ? Check : item.status === 'in_progress' ? CircleDot : Circle;
  return (
    <li className={circleStyles.item}>
      <Icon size={16} aria-hidden />
      <span className={cx(circleStyles.itemTitle, done && circleStyles.itemDone)}>{item.title}</span>
      {done && onCheer && (
        open ? (
          <CheerButtons label={`Cheer ${item.title}`} selected={myCheer} onCheer={(emoji) => { onCheer(emoji, item.task); setOpen(false); }} />
        ) : (
          <button type="button" className={circleStyles.cheer} aria-label={`Cheer ${item.title}`} onClick={() => setOpen(true)}>
            {myCheer ?? '👏'}
          </button>
        )
      )}
    </li>
  );
};

/** Read-only items: a friend's day (cheerable when done) or a shared list (not). */
export const ItemList = ({ items, cheerOf, onCheer }: { items: CircleDayItem[]; cheerOf?: (key: string) => CheerEmoji | undefined; onCheer?: Cheer }) =>
  items.length ? (
    <ul className={circleStyles.items}>
      {items.map((item) => (
        <ItemRow key={item.task} item={item} myCheer={cheerOf?.(taskTargetKey(item.task))} onCheer={onCheer} />
      ))}
    </ul>
  ) : null;

/** Their day: "3 of 5 done", cheers for the day, and the items at titles detail. */
export const DaySection = ({ day, onCheer }: { day: PersonDayResponse; onCheer: Cheer }) => {
  const cheerOf = (key: string) => day.myCheers.find((c) => c.targetKey === key)?.emoji;
  const { progress } = day;
  return (
    <Card title="Today">
      <p>
        {circleProgressLabel(progress)}
        {progress.inProgress ? ` · ${progress.inProgress} in progress` : ''}
      </p>
      <CircleBar ratio={circleProgressRatio(progress)} complete={progress.total > 0 && progress.done === progress.total} label={circleProgressLabel(progress)} />
      {day.detail === 'progress' && <p className={circleStyles.meta}>{day.person.name} shares their progress, not the items.</p>}
      <ItemList items={day.items} cheerOf={cheerOf} onCheer={onCheer} />
      <CheerButtons label={`Cheer ${day.person.name}'s day`} selected={cheerOf(dayTargetKey(day.date))} onCheer={(emoji) => onCheer(emoji)} />
    </Card>
  );
};
