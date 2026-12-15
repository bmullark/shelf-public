import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet } from '@indy-kitty/ui-primitives';
import { MessageSquare, Hand } from 'lucide-react-native';

interface PersonDayAddMenuProps {
  visible: boolean;
  nudgedToday: boolean;
  onNote: () => void;
  onNudge: () => void;
  onClose: () => void;
}

/** The + menu on a friend's day: leave a note, or nudge (once a day). */
export const PersonDayAddMenu: React.FC<PersonDayAddMenuProps> = ({ visible, nudgedToday, onNote, onNudge, onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const row = (label: string, icon: React.ReactNode, onPress: () => void, disabled = false) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, minHeight: 48, opacity: disabled ? 0.5 : 1 }}
    >
      {icon}
      <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} bottomInset={insets.bottom}>
      <View>
        {row('Leave a note', <MessageSquare size={22} color={theme.roles.accentText} />, onNote)}
        {row(nudgedToday ? 'Nudged today' : 'Nudge', <Hand size={22} color={theme.roles.accentText} />, onNudge, nudgedToday)}
      </View>
    </BottomSheet>
  );
};
