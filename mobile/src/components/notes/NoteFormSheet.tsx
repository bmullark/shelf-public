import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Checkbox, Input, Modal } from '@indy-kitty/ui-primitives';
import { canSaveNote, noteVisibilityApplies } from '@indy-kitty/shared';
import { useNoteForm } from './NoteFormContext';
import { CaptureKindToggle } from './CaptureKindToggle';
import { NoteListField } from './NoteListField';
import { NoteListChooser } from './NoteListChooser';
import { NoteVisibilityField } from './NoteVisibilityField';
import { FocusChip } from '../task-form/FocusChip';

const today = () => new Date().toISOString().split('T')[0];

/** "today's plan", or the plan for the day Home is showing. */
export const planLabel = (date: string): string =>
  date === today()
    ? 'Add to today’s plan'
    : `Add to the plan for ${new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`;

/** A note's title, body, list (only when opened from Home) and who sees it (only on a shared list).
 *  From Home's Quick add, a Task | Note toggle on top; a task is a title, an optional Focus time, a
 *  list and whether it goes on the day's plan (yes by default), with "More" to the full form. */
export const NoteFormSheet: React.FC = () => {
  const theme = useTheme();
  const { form, dispatch, save, saving, moreTaskOptions, canFocus } = useNoteForm();
  const close = () => dispatch({ type: 'close' });
  const isTask = form.capture && form.kind === 'task';
  const [choosingList, setChoosingList] = useState(false);
  const title = choosingList ? 'Choose a list' : form.editing ? 'Edit note' : form.capture ? 'Quick add' : 'New note';

  useEffect(() => {
    if (!form.open) setChoosingList(false);
  }, [form.open]);

  return (
    <Modal visible={form.open} onClose={close} title={title}>
      {choosingList ? (
        <NoteListChooser onDone={() => setChoosingList(false)} />
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          {form.capture && <CaptureKindToggle />}
          <Input
            value={form.title}
            onChangeText={(value) => dispatch({ type: 'title', value })}
            placeholder={isTask ? 'What needs doing?' : 'Title'}
            autoFocus={!form.editing}
            maxLength={120}
            accessibilityLabel={isTask ? 'Task title' : 'Note title'}
          />
          {isTask && canFocus && <FocusChip minutes={form.focusMinutes} onChange={(minutes) => dispatch({ type: 'focus', minutes })} />}
          {!isTask && (
            <Input
              value={form.body}
              onChangeText={(value) => dispatch({ type: 'body', value })}
              placeholder="Write the note…"
              multiline
              maxLength={5000}
              inputStyle={{ minHeight: 120, textAlignVertical: 'top' }}
              accessibilityLabel="Note text"
            />
          )}
          {!form.listFixed && <NoteListField onChoose={() => setChoosingList(true)} />}
          {isTask && form.planDate && (
            <Checkbox checked={form.onPlan} onChange={(value) => dispatch({ type: 'onPlan', value })} label={planLabel(form.planDate)} />
          )}
          {!isTask && noteVisibilityApplies(form.target.list) && <NoteVisibilityField />}
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {isTask && moreTaskOptions ? (
              <Button variant="secondary" onPress={moreTaskOptions} style={{ flex: 1 }}>
                More
              </Button>
            ) : (
              <Button variant="secondary" onPress={close} style={{ flex: 1 }}>
                Cancel
              </Button>
            )}
            <Button onPress={save} loading={saving} disabled={!canSaveNote(form)} style={{ flex: 1 }}>
              Save
            </Button>
          </View>
        </View>
      )}
    </Modal>
  );
};
