import { useState } from 'react';
import { useAssignProgrammeMutation, useGetProgrammesQuery, useGetTrainerClientsQuery } from '@indy-kitty/shared';
import { ModalShell } from '../../WorkoutBuilder/ModalShell';
import { Button } from '../../WorkoutBuilder/Button';
import { uiStyles as ui } from '../../ui';
import styles from './Clients.module.css';

interface AssignProgrammeModalProps {
  /** Fixed side of the assignment; the modal asks for the other. */
  clientId?: string;
  programmeId?: string;
  onClose: () => void;
  onAssigned?: (listId: string, clientId: string) => void;
}

interface Option {
  id: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export const AssignProgrammeModal = ({ clientId, programmeId, onClose, onAssigned }: AssignProgrammeModalProps) => {
  const pickingClient = !clientId;
  const programmes = useGetProgrammesQuery(undefined, { skip: pickingClient });
  const clients = useGetTrainerClientsQuery(undefined, { skip: !pickingClient });
  const [assign, { isLoading }] = useAssignProgrammeMutation();
  const [choice, setChoice] = useState<string | null>(null);
  const [error, setError] = useState('');

  const options: Option[] = pickingClient
    ? (clients.data?.clients ?? []).map((c) => ({
        id: c._id,
        label: c.name,
        hint: c.clientUser ? c.email ?? undefined : 'No app account yet — can’t receive programmes',
        disabled: !c.clientUser,
      }))
    : (programmes.data?.programmes ?? []).map((p) => ({ id: p._id, label: p.name, hint: `${p.sessionCount} sessions` }));

  const handleAssign = async () => {
    const target = { clientId: clientId ?? choice, programmeId: programmeId ?? choice };
    if (!target.clientId || !target.programmeId) return;
    setError('');
    try {
      const { list } = await assign({ clientId: target.clientId, programmeId: target.programmeId }).unwrap();
      onAssigned?.(list._id, target.clientId);
      onClose();
    } catch {
      setError('Could not assign the programme.');
    }
  };

  return (
    <ModalShell
      title={pickingClient ? 'Assign to client' : 'Assign a programme'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" fullWidth onClick={onClose}>
            Cancel
          </Button>
          <Button fullWidth disabled={!choice || isLoading} onClick={handleAssign}>
            {isLoading ? 'Assigning…' : 'Assign'}
          </Button>
        </>
      }
    >
      <p className={ui.muted}>
        The client gets their own copy, so you can swap exercises or tweak it for them without changing your template.
      </p>
      {options.length === 0 && <p className={ui.muted}>{pickingClient ? 'Add a client first.' : 'Build a programme first.'}</p>}
      <ul className={styles.optionList}>
        {options.map((o) => (
          <li key={o.id}>
            <label className={`${styles.option} ${o.disabled ? styles.optionDisabled : ''}`}>
              <input
                type="radio"
                name="assign-choice"
                disabled={o.disabled}
                checked={choice === o.id}
                onChange={() => setChoice(o.id)}
              />
              <span>
                {o.label}
                {o.hint && <span className={styles.optionHint}>{o.hint}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p className={ui.error}>{error}</p>}
    </ModalShell>
  );
};
