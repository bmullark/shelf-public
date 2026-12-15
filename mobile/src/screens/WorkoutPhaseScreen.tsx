import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useGetListQuery, useArchiveTaskMutation, canEditProgramme, type Task } from '@indy-kitty/shared';
import { Button } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';
import { ProgrammeHeader } from '../components/workout/programme/ProgrammeHeader';
import { SessionCard } from '../components/workout/programme/SessionCard';
import { ChevronRight, Dumbbell, Trash2 } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAppSelector } from '../store/hooks';
import { coachNameOf, isAssignedToMe } from '../utils/trainingProgramme';

type RouteParams = {
  WorkoutPhase: { phaseId: string };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'WorkoutPhase'>;

export const WorkoutPhaseScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RouteParams, 'WorkoutPhase'>>();
  const { phaseId } = route.params;
  const userId = useAppSelector((state) => state.auth?.user?._id);

  const { data, isLoading, error } = useGetListQuery(phaseId);
  const [archiveTask] = useArchiveTaskMutation();
  const [archiveTarget, setArchiveTarget] = React.useState<{ id: string; name: string } | null>(null);

  // A standalone session is a workout List with a single session — skip this
  // index and open the session directly (replace so Back returns to the
  // programmes list). Explicit programmes (settings.workout.kind === 'programme')
  // always show their session list, even with one session, so more can be added.
  const isProgramme = data?.list?.settings?.workout?.kind === 'programme';
  const singleDayId =
    !isProgramme && data?.tasks && data.tasks.length === 1 ? data.tasks[0]._id : null;
  useEffect(() => {
    if (singleDayId) {
      navigation.replace('WorkoutDay', { workoutDayId: singleDayId });
    }
  }, [singleDayId, navigation]);

  if (isLoading || singleDayId) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading workouts...
        </Text>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[styles.centered, { backgroundColor: theme.roles.surface }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
          Failed to load workouts
        </Text>
      </View>
    );
  }

  const { list, tasks } = data;
  // tasks are top-level only (sessions); exercise children are excluded by the API
  const workoutDays: Task[] = tasks || [];
  // A coach's programme arrives as the client's own copy: editing it never
  // changes the coach's template, and the coach can lock it (clientCanEdit).
  const coachName = isAssignedToMe(list, userId) ? coachNameOf(list) : null;
  const canEdit = canEditProgramme(list, userId);
  const addSession = () => navigation.navigate('WorkoutBuilder', { programmeListId: phaseId });

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      <ProgrammeHeader
        list={list}
        sessionCount={workoutDays.length}
        coachName={coachName}
        onBack={() => navigation.goBack()}
        onEdit={canEdit ? () => navigation.navigate('ProgrammeEdit', { phaseId }) : undefined}
        onAddSession={canEdit ? addSession : undefined}
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        {workoutDays.length === 0 ? (
          <View style={styles.centered}>
            <Dumbbell size={48} color={theme.roles.textMuted} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginTop: theme.spacing.lg,
                textAlign: 'center',
              }}
            >
              No sessions yet
            </Text>
            {canEdit && (
              <Button onPress={addSession} style={{ marginTop: theme.spacing.xl }}>+ Add your first session</Button>
            )}
          </View>
        ) : (
          workoutDays.map((day, index) => (
            <SessionCard
              key={day._id}
              session={day}
              number={index + 1}
              onPress={() => navigation.navigate('WorkoutDay', { workoutDayId: day._id })}
              right={
                <>
                  {canEdit && (
                    <Pressable
                      onPress={() => setArchiveTarget({ id: day._id, name: day.title })}
                      hitSlop={10}
                      accessibilityLabel={`Delete session ${day.title}`}
                    >
                      <Trash2 size={18} color={theme.roles.textMuted} />
                    </Pressable>
                  )}
                  <ChevronRight size={20} color={theme.roles.textMuted} />
                </>
              }
            />
          ))
        )}
      </ScrollView>

      <ConfirmDialog
        visible={archiveTarget !== null}
        title="Delete session?"
        message={
          archiveTarget
            ? `"${archiveTarget.name}" will be removed from this programme. Completed workout history is kept.`
            : ''
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        destructive
        onConfirm={async () => {
          const target = archiveTarget;
          setArchiveTarget(null);
          if (target) {
            try {
              await archiveTask({ id: target.id }).unwrap();
            } catch {
              // session stays; invalidation refetch keeps UI consistent
            }
          }
        }}
        onCancel={() => setArchiveTarget(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    padding: 24,
  },
});
