import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useGetExerciseDetailsQuery, getPreferredWeightUnit } from '@indy-kitty/shared';
import { useTheme } from '@indy-kitty/theme';
import { getSwapContext } from '../utils/exerciseSwap';
import { progressPoints } from '../utils/exerciseProgress';
import { useAppSelector } from '../store/hooks';
import { FormHeader } from '../components/form';
import { ExerciseProgressChart } from '../components/workout/charts/ExerciseProgressChart';
import { PersonalBestCard } from '../components/workout/history/PersonalBestCard';
import { SessionLogCard } from '../components/workout/history/SessionLogCard';
import type { RootStackParamList } from '../navigation/AppNavigator';

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** One exercise over time: weight / reps / RPE chart, personal bests and each session's sets. */
export const ExerciseHistoryScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const route = useRoute<RouteProp<RootStackParamList, 'ExerciseHistory'>>();
  const { exerciseId, exerciseName } = route.params;
  const user = useAppSelector((state) => state.auth?.user);

  const { data, isLoading } = useGetExerciseDetailsQuery(exerciseId);
  const unit = getPreferredWeightUnit(user);
  const title = exerciseName || (data?.exercise?.title as string | undefined) || 'Exercise history';
  const logs = data?.recentLogs ?? [];

  const center = { flex: 1, justifyContent: 'center' as const, alignItems: 'center' as const, padding: theme.spacing['2xl'] };

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <FormHeader title={title} subtitle="Your progress" onBack={() => navigation.goBack()} />

      {isLoading ? (
        <View style={center}>
          <ActivityIndicator size="large" color={theme.roles.accentText} />
        </View>
      ) : logs.length === 0 ? (
        <View style={center}>
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, textAlign: 'center' }}>
            No sessions logged yet for this exercise.
          </Text>
        </View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
          <ExerciseProgressChart points={progressPoints(logs.filter((l) => getSwapContext(l, exerciseId)?.kind !== 'swapped-to'))} unit={unit} />
          <PersonalBestCard best={data?.personalBest} user={user} unit={unit} />

          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textMuted,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Recent sessions ({logs.length})
          </Text>
          {logs.map((log) => (
            <SessionLogCard
              key={log._id}
              title={longDate(log.createdAt)}
              log={log}
              user={user}
              meta={log.totalVolume != null ? `${Math.round(log.totalVolume)} ${unit} total` : undefined}
              swap={getSwapContext(log, exerciseId)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
};
