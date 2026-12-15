import React from 'react';
import { View, Text, TextInput } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

export type SetField = 'weight' | 'reps' | 'rpe';

interface SetInputRowProps {
  setNumber: number;
  weight: string;
  reps: string;
  rpe: string;
  weightUnit: string;
  repsPlaceholder?: string;
  onChange: (field: SetField, value: string) => void;
}

/**
 * One logged set: weight / reps / RPE. Shared by the standalone and superset
 * flows so set logging looks and behaves the same everywhere.
 */
export const SetInputRow: React.FC<SetInputRowProps> = ({
  setNumber,
  weight,
  reps,
  rpe,
  weightUnit,
  repsPlaceholder = '10',
  onChange,
}) => {
  const theme = useTheme();

  const fieldBg = (filled: string) =>
    filled ? theme.roles.surface : theme.colors.neutral[100];
  const fieldColor = (filled: string) =>
    filled ? theme.roles.text : theme.colors.neutral[400];

  const handleRpe = (text: string) => {
    const num = parseFloat(text);
    if (text === '' || (num >= 1 && num <= 10)) onChange('rpe', text);
  };

  return (
    <View style={{ padding: theme.spacing.md, backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.md }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.sm,
        }}
      >
        Set {setNumber}
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: weight ? theme.roles.textMuted : theme.colors.neutral[400], marginBottom: 4 }}>
            Weight ({weightUnit})
          </Text>
          <TextInput
            value={weight}
            onChangeText={(t) => onChange('weight', t)}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={theme.colors.neutral[400]}
            style={{
              padding: theme.spacing.sm,
              backgroundColor: fieldBg(weight),
              borderRadius: theme.borderRadius.sm,
              fontSize: theme.typography.fontSize.base,
              color: fieldColor(weight),
            }}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: reps ? theme.roles.textMuted : theme.colors.neutral[400], marginBottom: 4 }}>
            Reps
          </Text>
          <TextInput
            value={reps}
            onChangeText={(t) => onChange('reps', t)}
            keyboardType="numeric"
            placeholder={repsPlaceholder}
            placeholderTextColor={theme.colors.neutral[400]}
            style={{
              padding: theme.spacing.sm,
              backgroundColor: fieldBg(reps),
              borderRadius: theme.borderRadius.sm,
              fontSize: theme.typography.fontSize.base,
              color: fieldColor(reps),
            }}
          />
        </View>
        <View style={{ width: 60 }}>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: rpe ? theme.roles.textMuted : theme.colors.neutral[400], marginBottom: 4 }}>
            RPE
          </Text>
          <TextInput
            value={rpe}
            onChangeText={handleRpe}
            keyboardType="numeric"
            placeholder="—"
            placeholderTextColor={theme.colors.neutral[400]}
            style={{
              padding: theme.spacing.sm,
              backgroundColor: fieldBg(rpe),
              borderRadius: theme.borderRadius.sm,
              fontSize: theme.typography.fontSize.base,
              color: fieldColor(rpe),
              textAlign: 'center',
            }}
          />
        </View>
      </View>
    </View>
  );
};
