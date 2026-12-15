import { useParams } from 'react-router-dom';
import {
  useGetPersonDayQuery,
  useSendEncouragementMutation,
  type CheerEmoji,
  type SendEncouragementRequest,
} from '@indy-kitty/shared';
import { BackLink, EmptyState, LoadingState, PageHeader, alertDialog, uiStyles } from '../../components/ui';
import { circleStyles } from '../../components/circle';
import { DaySection } from './DaySection';
import { ListSection, WeekSection } from './SharedSections';
import { EncourageCard } from './EncourageCard';

const errorMessage = (err: unknown) => (err as { data?: { error?: string } })?.data?.error ?? 'Please try again.';

/** What a friend shares with you, read-only: their day, week and lists; cheer, leave a note or nudge (docs/features/circle.md). */
export const PersonDay = () => {
  const { userId = '' } = useParams();
  const date = new Date().toISOString().slice(0, 10);
  const { data: day, isLoading, isError } = useGetPersonDayQuery({ userId, date });
  const [send, { isLoading: sending }] = useSendEncouragementMutation();

  const sendIt = async (request: Omit<SendEncouragementRequest, 'to'>, sent?: string) => {
    try {
      await send({ to: userId, ...request }).unwrap();
      if (sent) alertDialog(sent);
      return true;
    } catch (err) {
      alertDialog('Couldn’t send', errorMessage(err));
      return false;
    }
  };
  const cheer = (emoji: CheerEmoji, task?: string) => {
    sendIt({ kind: 'cheer', day: date, emoji, ...(task ? { task } : {}) });
  };

  const firstName = day?.person.name.split(' ')[0] ?? '';

  return (
    <div className={uiStyles.page}>
      <BackLink fallback="/circle" fallbackLabel="Circle" />
      <PageHeader eyebrow="Circle" title={day ? day.person.name : 'Their day'} subtitle={new Date(`${date}T12:00:00Z`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })} />
      {isLoading && <LoadingState />}
      {isError && <EmptyState title="Nothing shared">They aren’t sharing anything with you right now.</EmptyState>}
      {day && (
        <div className={circleStyles.sections}>
          {day.sharesDay && <DaySection day={day} onCheer={cheer} />}
          {day.week && <WeekSection week={day.week} />}
          {day.lists.map((list) => (
            <ListSection key={list._id} list={list} />
          ))}
          <EncourageCard
            name={firstName}
            nudgedToday={day.nudgedToday}
            sending={sending}
            onNote={(text) => sendIt({ kind: 'plan_note', day: date, text }, 'Note left')}
            onNudge={(template) => sendIt({ kind: 'nudge', template }, 'Nudge sent')}
          />
        </div>
      )}
    </div>
  );
};
