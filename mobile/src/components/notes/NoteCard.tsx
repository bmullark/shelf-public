import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronDown, ChevronRight, Lock, StickyNote } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, showDialog } from '@indy-kitty/ui-primitives';
import { canDeleteNote, isNoteAuthor, noteDateLabel, useDeleteNoteMutation, type List, type Note } from '@indy-kitty/shared';
import { useAppSelector } from '../../store/hooks';
import { useNoteForm } from './NoteFormContext';

interface NoteCardProps {
  note: Note;
  /** The note's list, for who may delete it and the edit form's audience label. */
  list?: List | null;
}

/** A note collapsed to its title; tap to read the whole note, and edit or delete it. */
export const NoteCard: React.FC<NoteCardProps> = ({ note, list }) => {
  const theme = useTheme();
  const me = useAppSelector((s) => s.auth?.user?._id);
  const { editNote } = useNoteForm();
  const [deleteNote, { isLoading: deleting }] = useDeleteNoteMutation();
  const [open, setOpen] = useState(false);

  const mine = isNoteAuthor(note, me);
  const meta = [mine ? null : note.author.name, noteDateLabel(note.createdAt)].filter(Boolean).join(' · ');
  const Chevron = open ? ChevronDown : ChevronRight;

  const confirmDelete = () =>
    showDialog('Delete note?', note.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteNote({ _id: note._id, list: note.list }) },
    ]);

  return (
    <View
      style={{
        backgroundColor: theme.roles.surface,
        borderRadius: theme.shape.radiusCard,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
        marginBottom: theme.spacing.sm,
      }}
    >
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`Note: ${note.title}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md }}
      >
        <StickyNote size={18} color={theme.roles.accentText} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }} numberOfLines={open ? undefined : 1}>
            {note.title}
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: 2 }}>{meta}</Text>
        </View>
        {note.visibility === 'private' && <Lock size={14} color={theme.roles.textMuted} accessibilityLabel="Only you can see this" />}
        <Chevron size={18} color={theme.roles.textMuted} />
      </Pressable>

      {open && (
        <View style={{ paddingHorizontal: theme.spacing.md, paddingBottom: theme.spacing.md, gap: theme.spacing.md }}>
          {note.body ? <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text, lineHeight: 22 }}>{note.body}</Text> : null}
          {(mine || canDeleteNote(note, list, me)) && (
            <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
              {mine && (
                <Button size="small" variant="secondary" onPress={() => editNote(note, list)}>
                  Edit
                </Button>
              )}
              {canDeleteNote(note, list, me) && (
                <Button size="small" variant="ghost" onPress={confirmDelete} loading={deleting}>
                  Delete
                </Button>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
};
