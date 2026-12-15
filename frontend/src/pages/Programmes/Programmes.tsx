import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { useGetProgrammesQuery } from '@indy-kitty/shared';
import { Button } from '../../components/WorkoutBuilder/Button';
import { PageHeader, EmptyState, uiStyles as ui } from '../../components/ui';
import { AssignProgrammeModal } from '../../components/coaching/clients/AssignProgrammeModal';
import styles from '../../components/coaching/clients/Clients.module.css';

export const Programmes = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useGetProgrammesQuery();
  const [assigning, setAssigning] = useState<string | null>(null);
  const programmes = data?.programmes ?? [];

  const actions = (
    <>
      <Button variant="secondary" onClick={() => navigate('/programmes/import')}>
        <FileSpreadsheet size={16} /> Import spreadsheet
      </Button>
      <Button onClick={() => navigate('/programmes/new')}>
        <Plus size={16} /> New programme
      </Button>
    </>
  );

  return (
    <div className={ui.page}>
      <PageHeader eyebrow="Coaching" title="Programmes" subtitle="Your templates. Assign one to give a client their own editable copy." actions={actions} />

      {isLoading && <p className={ui.muted}>Loading…</p>}
      {isError && <p className={ui.error}>Could not load programmes.</p>}
      {!isLoading && programmes.length === 0 && (
        <EmptyState title="No programmes yet" action={actions}>
          Build one with the drag-and-drop builder, or import a coaching spreadsheet.
        </EmptyState>
      )}

      <div className={styles.grid}>
        {programmes.map((p) => (
          <article key={p._id} className={styles.clientCard}>
            <div>
              <h2 className={styles.name}>{p.name}</h2>
              <span className={ui.muted}>Updated {new Date(p.updatedAt).toLocaleDateString()}</span>
            </div>
            <dl className={styles.facts}>
              <div>
                <dt>Sessions</dt>
                <dd>{p.sessionCount}</dd>
              </div>
              <div>
                <dt>Assigned</dt>
                <dd>{p.assignedCount}</dd>
              </div>
            </dl>
            <div className={styles.itemActions}>
              <Link className={ui.linkButton} to={`/programmes/${p._id}`}>
                Edit
              </Link>
              <button type="button" className={ui.linkButton} onClick={() => setAssigning(p._id)}>
                Assign to client
              </button>
            </div>
          </article>
        ))}
      </div>

      {assigning && (
        <AssignProgrammeModal
          programmeId={assigning}
          onClose={() => setAssigning(null)}
          onAssigned={(_, clientId) => navigate(`/clients/${clientId}`)}
        />
      )}
    </div>
  );
};
