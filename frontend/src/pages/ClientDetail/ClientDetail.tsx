import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import {
  useArchiveTrainerClientMutation,
  useGetClientProgressQuery,
  useGetTrainerClientQuery,
} from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { PageHeader, Card, StatGrid, StatTile, uiStyles as ui, confirmDialog, BackLink } from '../../components/ui';
import { AdherenceChart, ExerciseProgressChart } from '../../components/coaching/charts';
import { ClientFormModal } from '../../components/coaching/clients/ClientFormModal';
import { ProgrammesCard } from '../../components/coaching/clients/ProgrammesCard';
import { AppointmentsCard } from '../../components/coaching/clients/AppointmentsCard';
import { BillingCard } from '../../components/coaching/clients/BillingCard';
import { InviteCard } from '../../components/coaching/clients/InviteCard';
import { RecentSessionsCard } from '../../components/coaching/clients/RecentSessionsCard';
import { relativeDay } from '../../components/coaching/clients/format';
import styles from '../../components/coaching/clients/Clients.module.css';

export const ClientDetail = () => {
  const { clientId = '' } = useParams();
  const navigate = useNavigate();
  const { data, isLoading, isError } = useGetTrainerClientQuery(clientId);
  const { data: progress } = useGetClientProgressQuery({ clientId, weeks: 12 }, { skip: !clientId });
  const [archive] = useArchiveTrainerClientMutation();
  const [editing, setEditing] = useState(false);

  if (isLoading) return <div className={ui.page}><p className={ui.muted}>Loading…</p></div>;
  if (isError || !data) return <div className={ui.page}><p className={ui.error}>Client not found.</p></div>;

  const { client, programmes } = data;
  const summary = progress?.summary;

  return (
    <div className={ui.page}>
      <BackLink fallback="/clients" fallbackLabel="Clients" className={ui.linkButton} />
      <PageHeader
        title={client.name}
        subtitle={[client.email, client.phone].filter(Boolean).join(' · ') || 'No contact details'}
        actions={
          <Button variant="secondary" onClick={() => setEditing(true)}>
            <Pencil size={14} /> Edit
          </Button>
        }
      />

      <StatGrid>
        <StatTile label="Workouts completed" value={summary?.completedSessions ?? 0} />
        <StatTile label="Last 30 days" value={summary?.sessionsLast30Days ?? 0} hint="workouts" />
        <StatTile label="Last workout" value={relativeDay(summary?.lastSessionAt)} />
        <StatTile label="Average RPE" value={summary?.averageRpe ?? '—'} />
      </StatGrid>

      <div className={styles.layout}>
        <div className={styles.column}>
          <AdherenceChart weekly={progress?.weekly ?? []} />
          <ExerciseProgressChart exercises={progress?.exercises ?? []} />
          <RecentSessionsCard clientId={client._id} sessions={progress?.recentSessions ?? []} />
        </div>
        <div className={styles.column}>
          {!client.clientUser && <InviteCard client={client} />}
          <ProgrammesCard clientId={client._id} canAssign={Boolean(client.clientUser)} programmes={programmes} />
          <AppointmentsCard clientId={client._id} clientName={client.name} />
          {(client.goals || client.notes) && (
            <Card title="Goals & notes">
              {client.goals && <p className={styles.prose}>{client.goals}</p>}
              {client.notes && <p className={`${styles.prose} ${ui.muted}`}>{client.notes}</p>}
            </Card>
          )}
          <BillingCard billing={client.billing} />
          <button
            type="button"
            className={ui.linkButton}
            onClick={async () => {
              if (!(await confirmDialog({ title: `Archive ${client.name}?`, message: 'Their programmes and history are kept.', confirmLabel: 'Archive' }))) return;
              await archive(client._id);
              navigate('/clients');
            }}
          >
            Archive client
          </button>
        </div>
      </div>

      {editing && <ClientFormModal client={client} onClose={() => setEditing(false)} />}
    </div>
  );
};
