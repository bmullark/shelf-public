import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme, type Theme } from '@indy-kitty/theme';
import { Button, Chip, EmptyState, ScreenHeader } from '@indy-kitty/ui-primitives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGetWorkoutSessionsQuery } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { WorkoutHistoryCard } from '../components/workout/history/WorkoutHistoryCard';

type Nav = NativeStackNavigationProp<RootStackParamList, 'WorkoutHistory'>;
type Filter = 'all' | 'completed' | 'abandoned';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'abandoned', label: 'Abandoned' },
];

export const WorkoutHistoryScreen = () => {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');
  const { data, isLoading, error, refetch } = useGetWorkoutSessionsQuery({});

  const sessions = data?.sessions ?? [];
  const filtered = filter === 'all' ? sessions : sessions.filter((s) => s.status === filter);

  const body = () => {
    if (isLoading) {
      return (
        <View style={styles.state}>
          <ActivityIndicator size="large" color={theme.roles.accent} />
          <Text style={styles.stateText}>Loading workout history…</Text>
        </View>
      );
    }
    if (error) {
      return (
        <View style={styles.state}>
          <Text style={styles.errorText}>Couldn’t load workout history</Text>
          <Button variant="secondary" size="small" onPress={refetch}>Try again</Button>
        </View>
      );
    }
    if (filtered.length === 0) {
      return (
        <EmptyState
          title="No workouts yet"
          message={filter === 'all' ? 'Finished and abandoned sessions show up here.' : `No ${filter} workouts.`}
          action={{ label: 'Browse workouts', onPress: () => navigation.navigate('WorkoutList') }}
        />
      );
    }
    return (
      <View style={styles.list}>
        {filtered.map((session) => (
          <WorkoutHistoryCard
            key={session._id}
            session={session}
            onPress={() =>
              session.status !== 'in_progress'
                ? navigation.navigate('WorkoutSessionDetail', { sessionId: session._id })
                : navigation.navigate('ActiveWorkout', { sessionId: session._id })
            }
          />
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Workout history"
        subtitle={isLoading || error ? undefined : `${filtered.length} ${filtered.length === 1 ? 'workout' : 'workouts'}`}
        onBack={navigation.goBack}
        topInset={insets.top}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.filters}>
          {FILTERS.map((f) => (
            <Chip key={f.value} label={f.label} selected={filter === f.value} onPress={() => setFilter(f.value)} />
          ))}
        </View>
        {body()}
      </ScrollView>
    </View>
  );
};

const makeStyles = (theme: Theme) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.roles.bg,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing['4xl'],
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.lg,
  },
  list: {
    gap: theme.spacing.md,
  },
  state: {
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing['4xl'],
  },
  stateText: {
    fontSize: theme.typography.fontSize.md,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.roles.textSubtle,
  },
  errorText: {
    fontSize: theme.typography.fontSize.md,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.roles.danger,
  },
});
