import { useMemo } from 'react';
import { prepPromptText, type EventOccurrence } from '@indy-kitty/shared';
import { useOccurrences } from './useOccurrences';
import styles from './Events.module.css';

interface EventPrepPromptsProps {
  anchor: Date;
  /** Task ids already on the plan. */
  addedTaskIds: Set<string>;
  onAdd: (taskId: string) => void;
  days?: number;
}

/** "Piano lesson Wed 11:00 — nothing logged since last time. Time to prep?" with one-tap adds. */
export const EventPrepPrompts = ({ anchor, addedTaskIds, onAdd, days = 7 }: EventPrepPromptsProps) => {
  const { occurrences } = useOccurrences(anchor, days);

  const prompts = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ occ: EventOccurrence; text: string }> = [];
    for (const occ of occurrences) {
      if (seen.has(occ.event._id)) continue;
      const text = prepPromptText(occ);
      if (!text) continue;
      seen.add(occ.event._id);
      out.push({ occ, text });
    }
    return out;
  }, [occurrences]);

  if (prompts.length === 0) return null;

  return (
    <section className={styles.section}>
      {prompts.map(({ occ, text }) => (
        <div key={occ.event._id} className={styles.prompt}>
          <p className={styles.promptText}>💡 {text}</p>
          {occ.linkedTasks
            .filter((t) => t.state !== 'done')
            .map((t) => (
              <div key={t._id} className={styles.promptRow}>
                <span>{t.title}</span>
                {addedTaskIds.has(t._id) ? (
                  <span className={styles.check} aria-label="Added">✓</span>
                ) : (
                  <button type="button" className={styles.button} onClick={() => onAdd(t._id)}>
                    + Add
                  </button>
                )}
              </div>
            ))}
        </div>
      ))}
    </section>
  );
};
