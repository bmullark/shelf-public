import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarPlus, CheckSquare, ListChecks, StickyNote } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow } from '@indy-kitty/ui-primitives';
import { useNoteForm } from '../notes';
import { useProjectOverview } from './ProjectOverviewContext';

/** The project's "+" menu, laid out like the event's: a task, a note, a list, or an event inside it. */
export const AddToProjectSheet: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { project, sheet, open, close, navigation } = useProjectOverview();
  const { openNote } = useNoteForm();
  const icon = (Icon: typeof CheckSquare) => <Icon size={20} color={theme.roles.accentText} />;

  return (
    <BottomSheet visible={sheet.kind === 'add'} onClose={close} title={`Add to ${project.name}`} bottomInset={insets.bottom}>
      <ListRow title="Task" subtitle="A one-off step that doesn’t belong in a list" leading={icon(CheckSquare)} onPress={() => open({ kind: 'task' })} />
      <ListRow
        title="Note"
        subtitle="Context, decisions or links for the project"
        leading={icon(StickyNote)}
        onPress={() => {
          close();
          openNote({ list: project });
        }}
      />
      <ListRow title="List" subtitle="A group of tasks, like “Website” or “Materials to buy”" leading={icon(ListChecks)} onPress={() => open({ kind: 'newList' })} />
      <ListRow
        title="Event"
        subtitle="A launch, a deadline or a regular check-in"
        leading={icon(CalendarPlus)}
        onPress={() => {
          close();
          navigation.navigate('EventForm', { listId: project._id });
        }}
      />
    </BottomSheet>
  );
};
