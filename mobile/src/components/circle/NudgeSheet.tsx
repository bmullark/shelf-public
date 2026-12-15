import React, { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Chip, Input } from '@indy-kitty/ui-primitives';
import { NUDGE_TEMPLATES, PLAN_NOTE_MAX, type NudgeTemplate } from '@indy-kitty/shared';

interface NudgeSheetProps {
  visible: boolean;
  name: string;
  sending: boolean;
  onSend: (template: NudgeTemplate, text: string) => void;
  onClose: () => void;
}

/** A kind nudge from a set of templates, with an optional line of your own. One a day per person. */
export const NudgeSheet: React.FC<NudgeSheetProps> = ({ visible, name, sending, onSend, onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [template, setTemplate] = useState<NudgeTemplate>('you_got_this');
  const [text, setText] = useState('');

  return (
    <BottomSheet visible={visible} onClose={onClose} title={`Nudge ${name}`} bottomInset={insets.bottom}>
      <View style={{ gap: theme.spacing.md }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
          {NUDGE_TEMPLATES.map((t) => (
            <Chip key={t.key} label={t.label} selected={t.key === template} onPress={() => setTemplate(t.key)} />
          ))}
        </View>
        <Input value={text} onChangeText={setText} placeholder="Add a line (optional)" maxLength={PLAN_NOTE_MAX} />
        <Button
          onPress={() => {
            onSend(template, text.trim());
            setText('');
          }}
          loading={sending}
          fullWidth
        >
          Send nudge
        </Button>
      </View>
    </BottomSheet>
  );
};
