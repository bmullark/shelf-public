import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { checkTarget, dayKey, isGroupAdmin, scheduleByPerson, useGetGroupScheduleQuery, WEEKDAY_LABELS, type Group } from '@indy-kitty/shared';
import { Button, Card, cx, IconButton, LoadingState } from '../../../components/ui';
import { weekRange, weekStartOf } from '../../Overview/overviewModel';
import { PersonWeekRow } from './PersonWeekRow';
import styles from './family.module.css';

interface Props {
  group: Group;
  me: string;
  /** Extra header controls (the week/month toggle). */
  extra?: ReactNode;
}

const rangeLabel = (days: Date[]) =>
  `${days[0].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;

/** The family lens: everyone's week side by side, from the lists you share with them. Admins can add a check on a member's task. */
export const PeopleWeekCard = ({ group, me, extra }: Props) => {
  const groupId = group._id;
  const [weekOffset, setWeekOffset] = useState(0);
  const { days, range } = useMemo(() => weekRange(weekStartOf(new Date(), weekOffset)), [weekOffset]);
  const { data, isFetching } = useGetGroupScheduleQuery({ groupId, ...range });
  const rows = useMemo(() => (data ? scheduleByPerson(data) : []), [data]);
  const checked = useMemo(() => new Set((data?.tasks ?? []).map((t) => checkTarget(t)?._id).filter((id): id is string => !!id)), [data]);
  const today = dayKey(new Date());

  return (
    <Card
      title={`Who’s doing what · ${rangeLabel(days)}${isFetching ? ' · updating…' : ''}`}
      action={
        <div className={styles.actions}>
          {extra}
          <IconButton label="Previous week" size="sm" onClick={() => setWeekOffset((w) => w - 1)}>
            <ChevronLeft size={16} />
          </IconButton>
          <Button variant="ghost" size="sm" onClick={() => setWeekOffset(0)} disabled={weekOffset === 0}>
            This week
          </Button>
          <IconButton label="Next week" size="sm" onClick={() => setWeekOffset((w) => w + 1)}>
            <ChevronRight size={16} />
          </IconButton>
        </div>
      }
    >
      {!data ? (
        <LoadingState />
      ) : (
        <div className={styles.scroll}>
          <div className={styles.grid}>
            <span />
            {days.map((d, i) => (
              <span key={dayKey(d)} className={cx(styles.head, dayKey(d) === today && styles.headToday)}>
                <span>{WEEKDAY_LABELS[i]}</span>
                <span>{d.getDate()}</span>
              </span>
            ))}
            {rows.map((row) => (
              <Fragment key={row.person._id}>
                <PersonWeekRow row={row} days={days} me={me} canCheck={isGroupAdmin(group, me) && !isGroupAdmin(group, row.person._id)} checked={checked} />
              </Fragment>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};
