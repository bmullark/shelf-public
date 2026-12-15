import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { exerciseRefId, exerciseRefTitle, getPreferredWeightUnit, useGetWorkoutSessionQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../store/hooks';
import { sessionStats } from '../utils/exerciseProgress';
import { FormHeader } from '../components/form';
import { SessionStatsCard } from '../components/workout/history/SessionStatsCard';
import { SessionLogCard } from '../components/workout/history/SessionLogCard';
import type { RootStackParamList } from '../navigation/AppNavigator';

const titleOf = (ref: unknown): string | null =>
  ref && typeof ref === 'object' && 'title' in ref ? String((ref as { title: string }).title) : null;

/**
 * Read-only overview of a finished session, built from the server's logs (so it
 * shows every exercise, not just those since the player was reopened). Tap an
 * exercise for its weight / reps / RPE progress.
 */
export const WorkoutSessionDetailScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { sessionId } = useRoute<RouteProp<RootStackParamList, 'WorkoutSessionDetail'>>().params;
  const user = useAppSelector((state) => state.auth?.user);
  const unit = getPreferredWeightUnit(user);
  const { data, isLoading, error } = useGetWorkoutSessionQuery(sessionId, { refetchOnMountOrArgChange: true });
  const session = data?.session;
  const logs = session?.exerciseLogs ?? [];

  const when = session
    ? new Date(session.startTime).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <FormHeader title={titleOf(session?.workoutDay) ?? 'Workout'} subtitle={when} onBack={() => navigation.goBack()} />

      {isLoading ? (
        <ActivityIndicator style={{ marginTop: theme.spacing['2xl'] }} color={theme.roles.accentText} />
      ) : error || !session ? (
        <Text style={{ margin: theme.spacing.lg, color: theme.roles.textMuted, textAlign: 'center' }}>Couldn&apos;t load this workout.</Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
          <SessionStatsCard stats={sessionStats(logs, session.totalExercises, session.duration, unit)} />
          {logs.length === 0 ? (
            <Text style={{ color: theme.roles.textMuted, textAlign: 'center' }}>No exercises were logged.</Text>
          ) : (
            logs.map((log) => {
              const performed = log.substitutedExercise ?? log.exercise;
              const id = exerciseRefId(performed);
              const name = exerciseRefTitle(performed) ?? 'Exercise';
              return (
                <SessionLogCard
                  key={log._id}
                  title={name}
                  log={log}
                  user={user}
                  onPress={id ? () => navigation.navigate('ExerciseHistory', { exerciseId: id, exerciseName: name }) : undefined}
                />
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
};
