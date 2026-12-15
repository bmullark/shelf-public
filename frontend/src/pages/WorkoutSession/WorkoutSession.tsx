import { useParams } from 'react-router-dom';
import { useGetWorkoutSessionBreakdownQuery } from '@indy-kitty/shared';
import { uiStyles as ui, BackLink } from '../../components/ui';
import { SessionBreakdown } from '../../components/coaching/session';

/** /workouts/session/:sessionId — one of your own workouts, summed up. */
export const WorkoutSession = () => {
  const { sessionId = '' } = useParams();
  const query = useGetWorkoutSessionBreakdownQuery(sessionId, { skip: !sessionId });
  return (
    <SessionBreakdown
      query={query}
      back={<BackLink fallback="/workouts/history" fallbackLabel="History" className={ui.linkButton} />}
      notesTitle="Your notes"
    />
  );
};
