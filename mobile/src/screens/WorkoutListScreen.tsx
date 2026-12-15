import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useGetListsQuery, useArchiveListMutation } from '@indy-kitty/shared';
import { useTheme } from '@indy-kitty/theme';
import { Dumbbell, ChevronRight, Plus, Trash2 } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { ConfirmDialog } from '../components/ConfirmDialog';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'WorkoutList'>;

export const WorkoutListScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { data, isLoading, error } = useGetListsQuery({ type: 'workout' });
  const [archiveList] = useArchiveListMutation();
  const [archiveTarget, setArchiveTarget] = useState<{ id: string; name: string } | null>(null);

  const goToCreateWorkout = () => navigation.navigate('CreateListWizard', { initialType: 'workout' });

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading programmes...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.error, { backgroundColor: theme.roles.surface }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
          Failed to load workouts
        </Text>
      </View>
    );
  }

  const workoutPhases = data?.lists || [];

  if (workoutPhases.length === 0) {
    return (
      <View style={[styles.empty, { backgroundColor: theme.roles.surface }]}>
        <Dumbbell size={48} color={theme.roles.textMuted} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.xl,
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
            marginTop: theme.spacing.lg,
          }}
        >
          No Programmes
        </Text>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.textMuted,
            textAlign: 'center',
            marginTop: theme.spacing.sm,
          }}
        >
          You haven&apos;t created any programmes yet.
        </Text>
        <Pressable
          onPress={goToCreateWorkout}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            marginTop: theme.spacing.xl,
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.xl,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            ...theme.shadows.sm,
          }}
        >
          <Plus size={18} color={theme.roles.textOnAccent} />
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textOnAccent,
            }}
          >
            Create Programme
          </Text>
        </Pressable>
      </View>
    );
  }

  const getColorForIndex = (color: number | undefined) => {
    const colors = [
      theme.roles.accent,
      theme.roles.accent,
      theme.roles.accent,
      theme.roles.accent,
    ];
    return colors[color || 0] || colors[0];
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.colors.neutral[200],
        }}
      >
        <Pressable onPress={() => navigation.goBack()} style={{ marginBottom: theme.spacing.md }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
            ← Back to Home
          </Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md }}>
          <Text
            style={{
              flex: 1,
              fontSize: theme.typography.fontSize['2xl'],
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
            }}
          >
            Programmes
          </Text>
          <Pressable
            onPress={goToCreateWorkout}
            hitSlop={8}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.xs,
              paddingVertical: theme.spacing.xs,
              paddingHorizontal: theme.spacing.sm,
              backgroundColor: theme.roles.accent,
              borderRadius: theme.borderRadius.md,
            }}
          >
            <Plus size={16} color={theme.roles.textOnAccent} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textOnAccent,
              }}
            >
              New
            </Text>
          </Pressable>
        </View>
        <Text
          style={{
            fontSize: theme.typography.fontSize.sm,
            color: theme.roles.textMuted,
            marginTop: theme.spacing.xs,
          }}
        >
          Choose a programme to view its sessions
        </Text>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        <View style={{ gap: theme.spacing.md }}>
          {workoutPhases.map((phase) => (
            <Pressable
              key={phase._id}
              onPress={() => navigation.navigate('WorkoutPhase', { phaseId: phase._id })}
              style={{
                backgroundColor: theme.roles.bg,
                borderRadius: theme.borderRadius.lg,
                padding: theme.spacing.lg,
                borderLeftWidth: 4,
                borderLeftColor: getColorForIndex(phase.color),
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                ...theme.shadows.sm,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing.md }}>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.lg,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.text,
                      marginBottom: theme.spacing.xs,
                    }}
                  >
                    {phase.name}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
                  <Dumbbell size={24} color={getColorForIndex(phase.color)} />
                  <Pressable
                    onPress={() => setArchiveTarget({ id: phase._id, name: phase.name })}
                    hitSlop={10}
                    accessibilityLabel={`Delete programme ${phase.name}`}
                  >
                    <Trash2 size={18} color={theme.roles.textMuted} />
                  </Pressable>
                </View>
              </View>

              <View style={{ gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                    Sessions
                  </Text>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.base,
                      fontFamily: theme.typography.fontFamily.bold,
                      color: theme.roles.text,
                    }}
                  >
                    {phase.taskCount || 0}
                  </Text>
                </View>

                {(phase.settings?.workout?.showRestTimers ||
                  phase.settings?.workout?.showTempo ||
                  phase.settings?.workout?.showRPE) && (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                      Features
                    </Text>
                    <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
                      {phase.settings?.workout?.showRestTimers && (
                        <View
                          style={{
                            paddingHorizontal: theme.spacing.sm,
                            paddingVertical: theme.spacing.xs,
                            backgroundColor: theme.roles.surface,
                            borderRadius: theme.borderRadius.sm,
                          }}
                        >
                          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                            Rest Timers
                          </Text>
                        </View>
                      )}
                      {phase.settings?.workout?.showTempo && (
                        <View
                          style={{
                            paddingHorizontal: theme.spacing.sm,
                            paddingVertical: theme.spacing.xs,
                            backgroundColor: theme.roles.surface,
                            borderRadius: theme.borderRadius.sm,
                          }}
                        >
                          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                            Tempo
                          </Text>
                        </View>
                      )}
                      {phase.settings?.workout?.showRPE && (
                        <View
                          style={{
                            paddingHorizontal: theme.spacing.sm,
                            paddingVertical: theme.spacing.xs,
                            backgroundColor: theme.roles.surface,
                            borderRadius: theme.borderRadius.sm,
                          }}
                        >
                          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                            RPE
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                )}
              </View>

              <View
                style={{
                  paddingTop: theme.spacing.md,
                  borderTopWidth: theme.shape.borderWidth,
                  borderTopColor: theme.roles.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.sm,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: getColorForIndex(phase.color),
                  }}
                >
                  View Sessions
                </Text>
                <ChevronRight size={16} color={getColorForIndex(phase.color)} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={archiveTarget !== null}
        title="Delete programme?"
        message={
          archiveTarget
            ? `"${archiveTarget.name}" will be removed from your programmes. Completed workout history is kept.`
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
              await archiveList({ id: target.id }).unwrap();
            } catch {
              // list stays; invalidation refetch keeps UI consistent
            }
          }
        }}
        onCancel={() => setArchiveTarget(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    padding: 24,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
});
