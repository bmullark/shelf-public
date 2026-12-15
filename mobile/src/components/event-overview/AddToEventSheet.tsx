import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarPlus, CheckSquare, ListChecks, StickyNote, UserPlus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow } from '@indy-kitty/ui-primitives';
import { useEventOverview } from './EventOverviewContext';
import { useNoteForm } from '../notes';

/** The event's "+" menu: a task, a note, a list (its kind and who sees it are on the list form), an event
 *  inside it, or (admins) people. */
export const AddToEventSheet: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { event, isAdmin, sheet, open, close, navigation } = useEventOverview();
  const { openNote } = useNoteForm();
  const icon = (Icon: typeof CheckSquare) => <Icon size={20} color={theme.roles.accentText} />;

  return (
    <BottomSheet visible={sheet.kind === 'add'} onClose={close} title={`Add to ${event.name}`} bottomInset={insets.bottom}>
      <ListRow title="Task" subtitle="Something to get done, once or on repeat" leading={icon(CheckSquare)} onPress={() => open({ kind: 'task' })} />
      <ListRow
        title="Note"
        subtitle="Info for everyone, or a note to self, like the weather forecast"
        leading={icon(StickyNote)}
        onPress={() => {
          close();
          openNote({ list: event });
        }}
      />
      <ListRow title="List" subtitle="Shopping, who brings what, packing, a guest list" leading={icon(ListChecks)} onPress={() => open({ kind: 'newList' })} />
      <ListRow
        title="Event"
        subtitle="Part of this one, like the rehearsal dinner"
        leading={icon(CalendarPlus)}
        onPress={() => {
          close();
          navigation.navigate('EventForm', { listId: event._id });
        }}
      />
      {isAdmin && <ListRow title="People" subtitle="Invite people from your contacts and groups" leading={icon(UserPlus)} onPress={() => open({ kind: 'people' })} />}
    </BottomSheet>
  );
};
