import React, { useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Play } from 'lucide-react-native';
import { formatTimerClock } from '@indy-kitty/shared';
import { TimedSetOverlay } from './timer';

interface DurationExercisePanelProps {
  exerciseTitle: string;
  durationSeconds: number;
  sets: number;
  /** Seconds completed per set (string inputs, as typed). */
  values: string[];
  onChangeValue: (setIndex: number, value: string) => void;
}

/** Timed exercise: pick a set, run it full-screen, record seconds completed. */
export const DurationExercisePanel: React.FC<DurationExercisePanelProps> = ({ exerciseTitle, durationSeconds, sets, values, onChangeValue }) => {
  const theme = useTheme();
  const [setIndex, setSetIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const setLabel = sets > 1 ? `Set ${setIndex + 1} of ${sets}` : undefined;

  return (
    <View style={{ gap: theme.spacing.md }}>
      {setLabel && (
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {setLabel}
        </Text>
      )}
      <View style={{ padding: theme.spacing.xl, backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, alignItems: 'center' }}>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.sm }}>Target</Text>
        <Text style={{ fontSize: theme.typography.fontSize['2xl'], fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          {formatTimerClock(durationSeconds)}
        </Text>
        <Pressable
          onPress={() => setRunning(true)}
          style={{ marginTop: theme.spacing.md, paddingVertical: theme.spacing.md, paddingHorizontal: theme.spacing.xl, backgroundColor: theme.roles.accent, borderRadius: theme.borderRadius.md, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
        >
          <Play size={20} color={theme.roles.textOnAccent} fill={theme.roles.textOnAccent} />
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textOnAccent }}>Start Timer</Text>
        </Pressable>
      </View>
      <View style={{ padding: theme.spacing.md, backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.md }}>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: theme.spacing.xs }}>
          Seconds completed
        </Text>
        <TextInput
          value={values[setIndex] || ''}
          onChangeText={(text) => onChangeValue(setIndex, text)}
          keyboardType="numeric"
          placeholder={String(durationSeconds)}
          placeholderTextColor={theme.colors.neutral[400]}
          style={{ padding: theme.spacing.sm, backgroundColor: theme.roles.surface, borderRadius: theme.borderRadius.sm, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}
        />
      </View>
      {sets > 1 && setIndex < sets - 1 && (
        <Pressable
          onPress={() => setSetIndex(setIndex + 1)}
          style={{ padding: theme.spacing.md, backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.md, alignItems: 'center', borderWidth: theme.shape.borderWidth, borderColor: theme.roles.borderStrong }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
            Next Set →
          </Text>
        </Pressable>
      )}

      {running && (
        <TimedSetOverlay
          durationSeconds={durationSeconds}
          exerciseTitle={exerciseTitle}
          setLabel={setLabel}
          onCancel={() => setRunning(false)}
          onFinish={(worked) => {
            setRunning(false);
            if (worked > 0) onChangeValue(setIndex, String(worked));
          }}
        />
      )}
    </View>
  );
};
