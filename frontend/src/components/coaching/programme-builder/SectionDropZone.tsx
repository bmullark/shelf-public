import { useDndContext, useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { SECTION_LABEL, type WorkoutSectionDraft } from '@indy-kitty/shared';
import { SortableExerciseRow } from './SortableExerciseRow';
import { supersetLinks } from './supersets';
import { sectionDropId, type DropData } from './dndIds';
import styles from './Builder.module.css';

/** Row labels in the player's vocabulary: A1/A2 for supersets, B, C… otherwise. */
function rowLabels(section: WorkoutSectionDraft, links: boolean[]): string[] {
  if (section.type !== 'main') return section.exercises.map((_, i) => String(i + 1));
  let letter = -1;
  let member = 0;
  return section.exercises.map((_, i) => {
    const continues = i > 0 && links[i - 1];
    if (!continues) {
      letter += 1;
      member = 0;
    }
    member += 1;
    const grouped = continues || links[i];
    return `${String.fromCharCode(65 + (letter % 26))}${grouped ? member : ''}`;
  });
}

export const SectionDropZone = ({ section }: { section: WorkoutSectionDraft }) => {
  const data: DropData = { kind: 'section', section: section.type };
  const { setNodeRef } = useDroppable({ id: sectionDropId(section.type), data });
  const { over, active } = useDndContext();
  const overData = over?.data.current as DropData | undefined;
  const highlighted = Boolean(active) && overData?.section === section.type;
  const links = supersetLinks(section.exercises);
  const labels = rowLabels(section, links);

  return (
    <section ref={setNodeRef} className={`${styles.section} ${highlighted ? styles.sectionOver : ''}`} aria-label={SECTION_LABEL[section.type]}>
      <h3 className={styles.sectionTitle}>
        {SECTION_LABEL[section.type]} <span className={styles.tabCount}>{section.exercises.length}</span>
      </h3>
      <SortableContext items={section.exercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
        <ul className={styles.rows}>
          {section.exercises.map((exercise, i) => (
            <SortableExerciseRow
              key={exercise.id}
              exercise={exercise}
              section={section.type}
              label={labels[i]}
              linkedToNext={links[i]}
              isLast={i === section.exercises.length - 1}
            />
          ))}
        </ul>
      </SortableContext>
      {section.exercises.length === 0 && <p className={styles.dropHint}>Drop exercises here</p>}
    </section>
  );
};
