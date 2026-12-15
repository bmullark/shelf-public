import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckSquare, ListChecks, StickyNote } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow } from '@indy-kitty/ui-primitives';

interface ListAddMenuProps {
  visible: boolean;
  listName: string;
  onClose: () => void;
  onAddItem: () => void;
  onAddNote: () => void;
  onAddList: () => void;
}

/** A list's "+" menu, laid out like the event and project ones: an item, a note, or a list inside it. */
export const ListAddMenu: React.FC<ListAddMenuProps> = ({ visible, listName, onClose, onAddItem, onAddNote, onAddList }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const icon = (Icon: typeof CheckSquare) => <Icon size={20} color={theme.roles.accentText} />;
  const pick = (fn: () => void) => () => {
    onClose();
    fn();
  };
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Add to ${listName}`} bottomInset={insets.bottom}>
      <ListRow title="Item" subtitle="Something to get done" leading={icon(CheckSquare)} onPress={pick(onAddItem)} />
      <ListRow title="Note" subtitle="Context or a reminder, private or for everyone on the list" leading={icon(StickyNote)} onPress={pick(onAddNote)} />
      <ListRow title="List" subtitle="A group of items inside this one, with its own progress" leading={icon(ListChecks)} onPress={pick(onAddList)} />
    </BottomSheet>
  );
};
