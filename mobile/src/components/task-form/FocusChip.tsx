import React, { useState } from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip } from '@indy-kitty/ui-primitives';
import { Timer } from 'lucide-react-native';
import { FOCUS_TIME_OPTIONS } from '../../utils/focusTimer';

interface FocusChipProps {
  minutes: number | null;
  onChange: (minutes: number | null) => void;
}

/** "Focus" with a stopwatch: tap, pick a time, and it reads "Focus - 25 min" (highlighted). Tap again to change or turn off. */
export const FocusChip: React.FC<FocusChipProps> = ({ minutes, onChange }) => {
  const theme = useTheme();
  const [choosing, setChoosing] = useState(false);
  const pick = (value: number | null) => {
    onChange(value);
    setChoosing(false);
  };

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <Chip
        label={minutes ? `Focus - ${minutes} min` : 'Focus'}
        selected={Boolean(minutes) || choosing}
        icon={<Timer size={16} color={minutes || choosing ? theme.roles.accentText : theme.roles.textMuted} />}
        onPress={() => setChoosing((open) => !open)}
        style={{ alignSelf: 'flex-start' }}
      />
      {choosing && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }} accessibilityLabel="Focus time">
          {FOCUS_TIME_OPTIONS.map((m) => (
            <Chip key={m} label={`${m} min`} selected={m === minutes} onPress={() => pick(m)} />
          ))}
          {minutes != null && <Chip label="No timer" onPress={() => pick(null)} />}
        </View>
      )}
    </View>
  );
};
