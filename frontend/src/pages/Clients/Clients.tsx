import { useMemo, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { useGetTrainerClientsQuery } from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { PageHeader, EmptyState, StatGrid, StatTile, uiStyles as ui } from '../../components/ui';
import { ClientCard } from '../../components/coaching/clients/ClientCard';
import { ClientFormModal } from '../../components/coaching/clients/ClientFormModal';
import { AttentionStrip } from '../../components/coaching/clients/AttentionStrip';
import styles from '../../components/coaching/clients/Clients.module.css';

export const Clients = () => {
  const { data, isLoading, isError } = useGetTrainerClientsQuery();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const clients = useMemo(() => data?.clients ?? [], [data]);
  const visible = clients.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));

  const activeThisMonth = clients.filter((c) => (c.stats?.sessionsLast30Days ?? 0) > 0).length;
  const upcoming = clients.filter((c) => c.stats?.nextAppointmentAt).length;

  const addButton = (
    <Button onClick={() => setAdding(true)}>
      <UserPlus size={16} /> Add client
    </Button>
  );

  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Coaching" title="Clients" actions={addButton} />

      {clients.length > 0 && (
        <StatGrid>
          <StatTile label="Clients" value={clients.length} />
          <StatTile label="Trained in last 30 days" value={activeThisMonth} hint={`of ${clients.length}`} />
          <StatTile label="With an upcoming appointment" value={upcoming} />
        </StatGrid>
      )}
      {clients.length > 0 && <AttentionStrip clients={clients} />}

      {isLoading && <p className={ui.muted}>Loading clients…</p>}
      {isError && <p className={ui.error}>Could not load clients.</p>}
      {!isLoading && clients.length === 0 && (
        <EmptyState title="No clients yet" action={addButton}>
          Add a client by email and we&apos;ll send them an invite. Once they accept, you can assign programmes and follow their training.
        </EmptyState>
      )}

      {clients.length > 0 && (
        <>
          <div className={styles.toolbar}>
            <input
              className={ui.search}
              type="search"
              placeholder="Search clients"
              aria-label="Search clients"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className={styles.grid}>
            {visible.map((c) => (
              <ClientCard key={c._id} client={c} />
            ))}
          </div>
        </>
      )}

      {adding && <ClientFormModal onClose={() => setAdding(false)} />}
    </div>
  );
};
