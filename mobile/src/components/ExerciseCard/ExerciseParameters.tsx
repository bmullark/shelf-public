import { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, type Theme } from '@indy-kitty/theme';
import type { WorkoutMetadata } from '@indy-kitty/shared';

interface ExerciseParametersProps {
  workout: WorkoutMetadata;
  showTempo?: boolean;
  showRest?: boolean;
  showRPE?: boolean;
}

const formatTempo = (tempo?: string) => {
  if (!tempo || tempo === 'X') return 'Explosive (X)';
  if (tempo.length === 4) return `${tempo[0]}-${tempo[1]}-${tempo[2]}-${tempo[3]}`;
  return tempo;
};

/** The sets/reps/tempo/rest/RPE chip row for an exercise. */
export const ExerciseParameters = ({
  workout,
  showTempo = true,
  showRest = true,
  showRPE = true,
}: ExerciseParametersProps) => {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);

  return (
    <View style={styles.parameters}>
      <View style={styles.parameter}>
        <Text style={styles.paramLabel}>Sets:</Text>
        <Text style={styles.paramValue}>{workout.sets}</Text>
      </View>
      <View style={styles.parameter}>
        <Text style={styles.paramLabel}>Reps:</Text>
        <Text style={styles.paramValue}>{workout.reps}</Text>
      </View>
      {showTempo && workout.tempo && (
        <View style={styles.parameter}>
          <Text style={styles.paramLabel}>Tempo:</Text>
          <Text style={styles.paramValue}>{formatTempo(workout.tempo)}</Text>
        </View>
      )}
      {showRest && workout.rest && (
        <View style={styles.parameter}>
          <Text style={styles.paramLabel}>Rest:</Text>
          <Text style={styles.paramValue}>{workout.restSeconds}s</Text>
        </View>
      )}
      {showRPE && workout.rpe && (
        <View style={styles.parameter}>
          <Text style={styles.paramLabel}>RPE:</Text>
          <Text style={styles.paramValue}>{workout.rpe}</Text>
        </View>
      )}
    </View>
  );
};

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    parameters: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 16,
    },
    parameter: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    paramLabel: {
      fontSize: 14,
      color: theme.roles.textMuted,
      fontWeight: '500',
    },
    paramValue: {
      fontSize: 14,
      color: theme.roles.text,
      fontWeight: '700',
      backgroundColor: theme.roles.surface,
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
  });
