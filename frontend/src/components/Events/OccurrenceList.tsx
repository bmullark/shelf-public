import { useState } from 'react';
import type { EventOccurrence } from '@indy-kitty/shared';
import { EventOccurrenceCard } from './EventOccurrenceCard';
import { OccurrenceActions } from './OccurrenceActions';
import { buttonClass, cx } from '../ui';
import styles from './Events.module.css';

interface OccurrenceListProps {
  occurrences: EventOccurrence[];
  showDay?: boolean;
  /** Show the "⋯" toggle that opens cancel / move / restore. */
  editable?: boolean;
}

const keyOf = (o: EventOccurrence) => `${o.event._id}-${o.occurrenceDate}`;

/** A list of occurrence cards; at most one has its actions panel open. */
export const OccurrenceList = ({ occurrences, showDay, editable = true }: OccurrenceListProps) => {
  const [openKey, setOpenKey] = useState<string | null>(null);

  return (
    <ul className={styles.list}>
      {occurrences.map((occ) => {
        const key = keyOf(occ);
        return (
          <EventOccurrenceCard
            key={key}
            occurrence={occ}
            showDay={showDay}
            actions={
              editable ? (
                <button
                  type="button"
                  className={cx(buttonClass({ variant: 'ghost' }), styles.ghostButton)}
                  aria-label={`Change ${occ.event.title}`}
                  onClick={() => setOpenKey(openKey === key ? null : key)}
                >
                  ⋯
                </button>
              ) : undefined
            }
            footer={openKey === key ? <OccurrenceActions occurrence={occ} onDone={() => setOpenKey(null)} /> : undefined}
          />
        );
      })}
    </ul>
  );
};
