import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Archive, CalendarClock, Edit } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, ListRow } from '@indy-kitty/ui-primitives';

interface ListEditMenuProps {
  visible: boolean;
  onClose: () => void;
  onEditList: () => void;
  /** Hobby and project lists can hold events (a gig, lessons on a schedule). */
  onAddEvent?: () => void;
  /** Left out for a default list. */
  onArchiveOrDelete?: () => void;
}

/** A list's edit menu: edit it, add an event (hobby and project lists), archive or delete it. */
export const ListEditMenu: React.FC<ListEditMenuProps> = ({ visible, onClose, onEditList, onAddEvent, onArchiveOrDelete }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pick = (fn: () => void) => () => {
    onClose();
    fn();
  };
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Edit" bottomInset={insets.bottom}>
      <ListRow title="Edit list" subtitle="Name, date, weekly target, sharing" leading={<Edit size={20} color={theme.roles.accentText} />} onPress={pick(onEditList)} />
      {onAddEvent && (
        <ListRow
          title="Add event"
          subtitle="A one-off date, or a lesson or class on a schedule"
          leading={<CalendarClock size={20} color={theme.roles.accentText} />}
          onPress={pick(onAddEvent)}
        />
      )}
      {onArchiveOrDelete && (
        <ListRow
          title="Archive or delete"
          subtitle="Hide it in Archive, or remove it for everyone"
          leading={<Archive size={20} color={theme.roles.textMuted} />}
          onPress={pick(onArchiveOrDelete)}
        />
      )}
    </BottomSheet>
  );
};
