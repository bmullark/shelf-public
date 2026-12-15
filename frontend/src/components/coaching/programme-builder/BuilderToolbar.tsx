import { Link } from 'react-router-dom';
import { Save } from 'lucide-react';
import { useGetTrainerClientQuery } from '@indy-kitty/shared';
import { Button } from '../../WorkoutBuilder/Button';
import { uiStyles as ui, BackLink } from '../../ui';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import styles from './Builder.module.css';

const ClientBanner = ({ trainerClientId }: { trainerClientId: string }) => {
  const { data } = useGetTrainerClientQuery(trainerClientId);
  const name = data?.client.name ?? 'this client';
  return (
    <p className={styles.banner}>
      Editing <strong>{name}</strong>’s copy — changes here only affect their plan, not your template.{' '}
      <Link className={ui.linkButton} to={`/clients/${trainerClientId}`}>
        Back to {name}
      </Link>
    </p>
  );
};

export const BuilderToolbar = () => {
  const { state, dispatch, save, isSaving, saveError } = useProgrammeBuilder();
  const trainerClientId = state.assignment?.trainerClient;

  return (
    <div className={styles.toolbar}>
      <BackLink fallback="/programmes" fallbackLabel="Programmes" className={styles.back} />
      {trainerClientId && <ClientBanner trainerClientId={trainerClientId} />}
      <div className={styles.toolbarRow}>
        <input
          className={styles.nameInput}
          value={state.name}
          placeholder="Programme name, e.g. Knee – Phase 2"
          aria-label="Programme name"
          onChange={(e) => dispatch({ type: 'setName', name: e.target.value })}
        />
        <span className={ui.muted} aria-live="polite">
          {isSaving ? 'Saving…' : state.dirty ? 'Unsaved changes' : state.listId ? 'All changes saved' : ''}
        </span>
        <Button onClick={save} disabled={isSaving || (!state.dirty && Boolean(state.listId))}>
          <Save size={16} /> {state.listId ? 'Save' : 'Create programme'}
        </Button>
      </div>
      {saveError && <p className={ui.error}>{saveError}</p>}
    </div>
  );
};
