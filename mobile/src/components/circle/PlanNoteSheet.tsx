import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Input } from '@indy-kitty/ui-primitives';
import { PLAN_NOTE_MAX } from '@indy-kitty/shared';

interface PlanNoteSheetProps {
  visible: boolean;
  name: string;
  sending: boolean;
  onSend: (text: string) => void;
  onClose: () => void;
}

/** A short note dropped onto someone's day: it shows at the top of their Today. */
export const PlanNoteSheet: React.FC<PlanNoteSheetProps> = ({ visible, name, sending, onSend, onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');

  const send = () => {
    onSend(text.trim());
    setText('');
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Note for ${name}'s day`} bottomInset={insets.bottom}>
      <View style={{ gap: theme.spacing.md }}>
        <Input
          value={text}
          onChangeText={setText}
          placeholder="Good luck with the interview!"
          multiline
          maxLength={PLAN_NOTE_MAX}
          autoFocus
        />
        <Button onPress={send} disabled={!text.trim()} loading={sending} fullWidth>
          Leave note
        </Button>
      </View>
    </BottomSheet>
  );
};
