import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, SectionHeader } from '@indy-kitty/ui-primitives';
import { listLevelNotes, useGetNotesQuery, type List } from '@indy-kitty/shared';
import { NoteCard } from './NoteCard';
import { useNoteForm } from './NoteFormContext';

const COLLAPSED_COUNT = 3;

type NotesSectionProps = {
  /** Hide the header's Add action (pages whose + menu already adds notes). */
  hideAdd?: boolean;
} & (
  /** A list's own notes (item notes show on the item). */
  | { list: List; task?: undefined }
  /** One item's notes. `list` is its list, when known. */
  | { task: string; list?: List | null }
);

/** "Notes (n)" with an Add action, then the notes collapsed to titles. Shows the first few, then "Show all". */
export const NotesSection: React.FC<NotesSectionProps> = ({ list, task, hideAdd }) => {
  const theme = useTheme();
  const { openNote } = useNoteForm();
  const [showAll, setShowAll] = useState(false);
  const { data } = useGetNotesQuery(task ? { task } : { list: list!._id });

  const notes = useMemo(() => (task ? data?.notes ?? [] : listLevelNotes(data?.notes ?? [])), [data, task]);
  const visible = showAll ? notes : notes.slice(0, COLLAPSED_COUNT);
  const add = () => openNote({ list: list ?? null, task: task ?? null });

  if (!task && notes.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <SectionHeader title={notes.length ? `Notes (${notes.length})` : 'Notes'} action={hideAdd ? undefined : { label: 'Add note', onPress: add }} />
      {visible.map((note) => (
        <NoteCard key={note._id} note={note} list={list} />
      ))}
      {notes.length > COLLAPSED_COUNT && (
        <Button variant="ghost" size="small" onPress={() => setShowAll((v) => !v)}>
          {showAll ? 'Show fewer' : `Show all ${notes.length}`}
        </Button>
      )}
    </View>
  );
};
