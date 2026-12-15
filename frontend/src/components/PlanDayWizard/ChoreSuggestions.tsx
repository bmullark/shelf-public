import { useState } from 'react';
import { useGetChoreSuggestionsQuery, lastDoneLabel, rankingHint, type ChoreSuggestionsResponse } from '@indy-kitty/shared';
import styles from './ChoreSuggestions.module.css';

type Effort = 5 | 10 | 15;
type Suggestion = NonNullable<ChoreSuggestionsResponse['longChore']>;

interface ChoreSuggestionsProps {
  addedTaskIds: Set<string>;
  onAdd: (taskId: string) => void;
}

const ChoreCard = ({ suggestion, eyebrow, added, onAdd }: { suggestion: Suggestion; eyebrow?: string; added: boolean; onAdd: (id: string) => void }) => {
  const { task } = suggestion;
  const hint = rankingHint(suggestion);
  return (
    <button
      type="button"
      className={styles.card}
      disabled={added}
      onClick={() => onAdd(task._id)}
      aria-label={added ? `${task.title}, added` : `Add ${task.title} to today`}
    >
      <span className={styles.body}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <span className={styles.title}>{task.title}</span>
        <span className={styles.meta}>
          {task.effort ? `${task.effort} min · ` : ''}
          {lastDoneLabel(suggestion.daysSinceCompletion)}
        </span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <span aria-hidden className={styles.icon}>{added ? '✓' : '+'}</span>
    </button>
  );
};

/** Plan-your-day: "Got a few minutes?" chore by time slot, plus the overdue long chore. */
export const ChoreSuggestions = ({ addedTaskIds, onAdd }: ChoreSuggestionsProps) => {
  const { data } = useGetChoreSuggestionsQuery();
  const [effort, setEffort] = useState<Effort | null>(null);

  if (!data || (data.suggestions.length === 0 && !data.longChore)) return null;
  const buckets = ([5, 10, 15] as const).filter((m) => data.suggestions.some((s) => s.effortBucket === m));
  const picked = effort ? data.suggestions.find((s) => s.effortBucket === effort) : undefined;

  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>✨ Got a few minutes?</h3>
      {buckets.length > 0 && (
        <div className={styles.buckets}>
          {buckets.map((mins) => (
            <button
              key={mins}
              type="button"
              aria-pressed={effort === mins}
              className={effort === mins ? styles.bucketActive : styles.bucket}
              onClick={() => setEffort(effort === mins ? null : mins)}
            >
              {mins} min
            </button>
          ))}
        </div>
      )}
      {picked && <ChoreCard suggestion={picked} added={addedTaskIds.has(picked.task._id)} onAdd={onAdd} />}
      {data.longChore && (
        <ChoreCard
          suggestion={data.longChore}
          eyebrow="Overdue chore"
          added={addedTaskIds.has(data.longChore.task._id)}
          onAdd={onAdd}
        />
      )}
    </section>
  );
};
