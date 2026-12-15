import { useState } from 'react';
import { listLevelNotes, useGetNotesQuery, type List } from '@indy-kitty/shared';
import { Button, uiStyles } from '../ui';
import { NoteCard } from './NoteCard';
import { useNoteForm } from './NoteFormContext';
import styles from './Notes.module.css';

const COLLAPSED_COUNT = 3;

type NotesSectionProps = {
  /** Hide Add note (pages whose + menu adds notes). */
  hideAdd?: boolean;
} & (
  /** A list's own notes (item notes show on the item). */
  | { list: List; task?: undefined }
  /** One item's notes. `list` is its list, when known. */
  | { task: string; list?: List | null }
);

/** "Notes (n)" with Add note, then the notes collapsed to titles: the first few, then "Show all". */
export const NotesSection = ({ list, task, hideAdd }: NotesSectionProps) => {
  const { openNote } = useNoteForm();
  const [showAll, setShowAll] = useState(false);
  const { data } = useGetNotesQuery(task ? { task } : { list: list!._id });

  const all = data?.notes ?? [];
  const notes = task ? all : listLevelNotes(all);
  const visible = showAll ? notes : notes.slice(0, COLLAPSED_COUNT);

  if (!task && notes.length === 0) return null;

  return (
    <section className={styles.section} aria-label="Notes">
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{notes.length ? `Notes (${notes.length})` : 'Notes'}</h2>
        {!hideAdd && (
          <button type="button" className={uiStyles.linkButton} onClick={() => openNote({ list: list ?? null, task: task ?? null })}>
            Add note
          </button>
        )}
      </div>
      <ul className={styles.list}>
        {visible.map((note) => (
          <NoteCard key={note._id} note={note} list={list} />
        ))}
      </ul>
      {notes.length > COLLAPSED_COUNT && (
        <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show fewer' : `Show all ${notes.length}`}
        </Button>
      )}
    </section>
  );
};
