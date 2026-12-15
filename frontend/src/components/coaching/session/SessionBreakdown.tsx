import type { ReactNode } from 'react';
import type { ClientSessionBreakdown } from '@indy-kitty/shared';
import { Card, PageHeader, StatGrid, StatTile, uiStyles as ui } from '../../ui';
import { formatDateTime, SESSION_STATUS } from '../clients/format';
import { SessionSections } from './SessionSections';

interface Props {
  query: { data?: ClientSessionBreakdown; isLoading: boolean; isError: boolean };
  back: ReactNode;
  notesTitle: string;
}

/** One workout summed up: totals, the athlete's notes, then each exercise prescribed vs performed. */
export const SessionBreakdown = ({ query: { data, isLoading, isError }, back, notesTitle }: Props) => {
  if (isLoading) return <div className={ui.page}>{back}<p className={ui.muted}>Loading…</p></div>;
  if (isError || !data) return <div className={ui.page}>{back}<p className={ui.error}>Workout not found.</p></div>;

  const { session, totals, exercises } = data;
  return (
    <div className={ui.page}>
      {back}
      <PageHeader
        eyebrow={session.programmeName}
        title={session.sessionName}
        subtitle={`${formatDateTime(session.startTime)} · ${SESSION_STATUS[session.status]}`}
      />
      <StatGrid>
        <StatTile label="Volume" value={`${totals.volume.toLocaleString()} kg`} />
        <StatTile label="Exercises logged" value={`${totals.exercisesDone}/${totals.exercisesTotal}`} />
        <StatTile label="Sets · reps" value={`${totals.sets} · ${totals.reps}`} />
        <StatTile label="Duration" value={session.duration ? `${session.duration} min` : '—'} hint={session.overallRPE ? `RPE ${session.overallRPE}` : undefined} />
      </StatGrid>
      {(session.notes || session.mood) && (
        <Card title={notesTitle}>
          {session.mood && <p className={ui.muted}>Mood: {session.mood}</p>}
          {session.notes && <p>{session.notes}</p>}
        </Card>
      )}
      <SessionSections exercises={exercises} />
    </div>
  );
};
