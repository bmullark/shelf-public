import React from 'react';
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
import { useTheme } from '@indy-kitty/theme';
import { isWorkoutExercise, useGetTasksQuery, useGetListsQuery, type Task } from '@indy-kitty/shared';
import { ChevronLeft, Plus } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { ListGroupedTaskPicker } from '../components/ListGroupedTaskPicker';
import { groupTasksByList } from '../utils/listCategories';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'TaskList'>;

export const TaskListScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { data, isLoading, error } = useGetTasksQuery();
  const { data: listsData } = useGetListsQuery();

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading tasks...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.error, { backgroundColor: theme.roles.surface }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
          Error loading tasks
        </Text>
      </View>
    );
  }

  // A programme's exercises are logged in the workout, not listed here as tasks.
  const tasks = (data?.tasks || []).filter((t) => !isWorkoutExercise(t));
  const lists = listsData?.lists || [];
  // Grouped under their list (with a trailing "Unlisted" bucket) rather than a flat pool.
  const groups = groupTasksByList(lists, tasks, { includeUnlisted: true });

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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <ChevronLeft size={20} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
              Back
            </Text>
          </View>
        </Pressable>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text
              style={{
                fontSize: theme.typography.fontSize['2xl'],
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
              }}
            >
              My Tasks
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textMuted,
                marginTop: theme.spacing.xs,
              }}
            >
              {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.navigate('CreateTask')}
            style={{
              padding: theme.spacing.md,
              backgroundColor: theme.roles.accent,
              borderRadius: theme.borderRadius.md,
            }}
          >
            <Plus size={20} color={theme.roles.textOnAccent} />
          </Pressable>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        {tasks.length === 0 ? (
          <View style={styles.empty}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              No Tasks Yet
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.textMuted,
                textAlign: 'center',
                marginTop: theme.spacing.sm,
              }}
            >
              Create your first task to get started
            </Text>
          </View>
        ) : (
          <ListGroupedTaskPicker
            groups={groups}
            mode="navigate"
            onSelectTask={(task: Task) => navigation.navigate('TaskDetail', { taskId: task._id })}
          />
        )}
      </ScrollView>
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
    padding: 24,
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    paddingTop: 100,
  },
});
