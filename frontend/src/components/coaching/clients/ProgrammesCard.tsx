import { useState } from 'react';
import type { TrainerClientDetailResponse } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../../ui';
import { AssignProgrammeModal } from './AssignProgrammeModal';
import { ProgrammeRow, isPastProgramme } from './ProgrammeRow';
import styles from './Clients.module.css';

interface ProgrammesCardProps {
  clientId: string;
  canAssign: boolean;
  programmes: TrainerClientDetailResponse['programmes'];
}

export const ProgrammesCard = ({ clientId, canAssign, programmes }: ProgrammesCardProps) => {
  const [assigning, setAssigning] = useState(false);
  const current = programmes.filter((p) => !isPastProgramme(p));
  const past = programmes.filter(isPastProgramme);
  return (
    <Card
      title="Programmes"
      action={
        canAssign && (
          <button type="button" className={ui.linkButton} onClick={() => setAssigning(true)}>
            + Assign
          </button>
        )
      }
    >
      {!canAssign && <p className={ui.muted}>Programmes can be assigned once the client has an app account.</p>}
      {canAssign && current.length === 0 && <p className={ui.muted}>No current programme.</p>}
      <ul className={styles.list}>
        {current.map((p) => (
          <ProgrammeRow key={p._id} clientId={clientId} programme={p} />
        ))}
      </ul>
      {past.length > 0 && (
        <>
          <h3 className={styles.subheading}>Past programmes</h3>
          <ul className={styles.list}>
            {past.map((p) => (
              <ProgrammeRow key={p._id} clientId={clientId} programme={p} />
            ))}
          </ul>
        </>
      )}
      {assigning && <AssignProgrammeModal clientId={clientId} onClose={() => setAssigning(false)} />}
    </Card>
  );
};
