import { useState } from 'react';
import { useSelector } from 'react-redux';
import { ChevronDown, ChevronRight, Lock, StickyNote } from 'lucide-react';
import { canDeleteNote, isNoteAuthor, noteDateLabel, useDeleteNoteMutation, type List, type Note } from '@indy-kitty/shared';
import type { RootState } from '../../app/store';
import { Button, confirmDialog } from '../ui';
import { useNoteForm } from './NoteFormContext';
import styles from './Notes.module.css';

interface NoteCardProps {
  note: Note;
  /** The note's list, for who may delete it and the edit form's audience label. */
  list?: List | null;
}

/** A note collapsed to its title; click to read the whole note, and edit or delete it. */
export const NoteCard = ({ note, list }: NoteCardProps) => {
  const me = useSelector((state: RootState) => state.auth.user?._id);
  const { editNote } = useNoteForm();
  const [deleteNote, { isLoading: deleting }] = useDeleteNoteMutation();
  const [open, setOpen] = useState(false);

  const mine = isNoteAuthor(note, me);
  const deletable = canDeleteNote(note, list, me);
  const meta = [mine ? null : note.author.name, noteDateLabel(note.createdAt)].filter(Boolean).join(' · ');
  const Chevron = open ? ChevronDown : ChevronRight;

  const remove = async () => {
    if (await confirmDialog({ title: 'Delete note?', message: note.title, confirmLabel: 'Delete', destructive: true })) {
      deleteNote({ _id: note._id, list: note.list });
    }
  };

  return (
    <li className={styles.card}>
      <button type="button" className={styles.cardHead} onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label={`Note: ${note.title}`}>
        <StickyNote size={18} className={styles.icon} aria-hidden />
        <span className={styles.cardTitleBlock}>
          <span className={open ? styles.cardTitleOpen : styles.cardTitle}>{note.title}</span>
          <span className={styles.meta}>{meta}</span>
        </span>
        {note.visibility === 'private' && <Lock size={14} className={styles.muted} aria-label="Only you can see this" />}
        <Chevron size={18} className={styles.muted} aria-hidden />
      </button>
      {open && (
        <div className={styles.cardBody}>
          {note.body && <p className={styles.body}>{note.body}</p>}
          {(mine || deletable) && (
            <div className={styles.actions}>
              {mine && <Button size="sm" variant="secondary" onClick={() => editNote(note, list)}>Edit</Button>}
              {deletable && <Button size="sm" variant="ghost" onClick={remove} loading={deleting}>Delete</Button>}
            </div>
          )}
        </div>
      )}
    </li>
  );
};
