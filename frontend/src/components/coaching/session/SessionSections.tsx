import type { SessionExerciseBreakdown } from '@indy-kitty/shared';
import { Card } from '../../ui';
import { SessionExerciseRow } from './SessionExerciseRow';
import { SECTION_TITLES } from './prescriptionText';
import styles from './Session.module.css';

const ORDER: SessionExerciseBreakdown['section'][] = ['warmup', 'exercise', 'cooldown'];

export const SessionSections = ({ exercises }: { exercises: SessionExerciseBreakdown[] }) => (
  <>
    {ORDER.map((section) => {
      const rows = exercises.filter((e) => e.section === section);
      if (!rows.length) return null;
      const done = rows.filter((e) => e.status === 'done').length;
      return (
        <Card key={section} title={`${SECTION_TITLES[section]} · ${done}/${rows.length} logged`}>
          <ul className={styles.exercises}>
            {rows.map((e, i) => (
              <SessionExerciseRow key={e.id ?? i} exercise={e} />
            ))}
          </ul>
        </Card>
      );
    })}
  </>
);
