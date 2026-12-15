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
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetTaskQuery,
  type User,
  type TaskType,
} from '@indy-kitty/shared';
import { ChevronLeft, Settings2, Edit2 } from 'lucide-react-native';
import { AssignmentBanner } from '../components/task-detail/AssignmentBanner';
import { TaskDetailsCard } from '../components/task-detail/TaskDetailsCard';
import { TaskRotaCheckCard } from '../components/task-detail/TaskRotaCheckCard';
import { TaskActions } from '../components/task-detail/TaskActions';
import { TaskSettingsSheet } from '../components/task-detail/TaskSettingsSheet';
import { NotesSection } from '../components/notes';
import { TaskFocusTimer } from '../components/task-detail/TaskFocusTimer';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useAppSelector } from '../store/hooks';

type RouteParams = {
  TaskDetail: {
    taskId: string;
  };
};

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'TaskDetail'>;

export const TaskDetailScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RouteParams, 'TaskDetail'>>();
  const { taskId } = route.params;

  const user = useAppSelector((state) => state.auth.user);
  const { data, isLoading, error } = useGetTaskQuery(taskId);
  const [showSettings, setShowSettings] = useState(false);

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading task...
        </Text>
      </View>
    );
  }

  if (error || !data?.task) {
    return (
      <View style={[styles.error, { backgroundColor: theme.roles.surface }]}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>
          Task not found or access denied
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            marginTop: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.lg,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
          }}
        >
          <Text style={{ color: theme.roles.textOnAccent }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const task = data.task;
  const isOwner = user && (task.owner as User)._id === user._id;
  const myAssignmentStatus = user ? task.assigneeStatus?.[user._id] : undefined;
  const isPendingAssignee = myAssignmentStatus === 'pending';

  // Editing reuses the unified create wizard in edit mode.
  const handleOpenEdit = () => {
    navigation.navigate('CreateTask', { taskId: task._id });
  };

  const getStateBadgeColor = (state: string) => {
    switch (state) {
      case 'done':
        return theme.roles.success;
      case 'in_progress':
        return theme.roles.warning;
      default:
        return theme.colors.neutral[400];
    }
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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable onPress={() => navigation.goBack()}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
              <ChevronLeft size={20} color={theme.roles.accentText} />
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
                Back
              </Text>
            </View>
          </Pressable>
          <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
            {isOwner && (
              <Pressable
                onPress={handleOpenEdit}
                accessibilityRole="button"
                accessibilityLabel="Edit task"
                style={{
                  padding: theme.spacing.md,
                  backgroundColor: theme.roles.surface,
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: theme.roles.accent,
                }}
              >
                <Edit2 size={20} color={theme.roles.accentText} />
              </Pressable>
            )}
            <Pressable
              onPress={() => setShowSettings(true)}
              accessibilityRole="button"
              accessibilityLabel="Task settings"
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
              }}
            >
              <Settings2 size={20} color={theme.roles.textMuted} />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        {isPendingAssignee && <AssignmentBanner task={task} />}

        {/* Task Title */}
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
            marginBottom: theme.spacing.md,
          }}
        >
          {task.title}
        </Text>

        {/* State and Type Badges */}
        <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg }}>
          <View
            style={{
              paddingVertical: theme.spacing.xs,
              paddingHorizontal: theme.spacing.md,
              backgroundColor: getStateBadgeColor(task.state),
              borderRadius: theme.borderRadius.full,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textOnAccent,
                fontFamily: theme.typography.fontFamily.semibold,
              }}
            >
              {task.state}
            </Text>
          </View>
          {task.type && (
            <View
              style={{
                paddingVertical: theme.spacing.xs,
                paddingHorizontal: theme.spacing.md,
                backgroundColor: theme.colors.neutral[200],
                borderRadius: theme.borderRadius.full,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  color: theme.roles.textMuted,
                }}
              >
                {(task.type as TaskType).name}
              </Text>
            </View>
          )}
        </View>

        {/* Description */}
        {task.description && (
          <View
            style={{
              padding: theme.spacing.lg,
              backgroundColor: theme.roles.bg,
              borderRadius: theme.borderRadius.lg,
              marginBottom: theme.spacing.lg,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.sm,
              }}
            >
              Description
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.textMuted,
                lineHeight: 24,
              }}
            >
              {task.description}
            </Text>
          </View>
        )}

        <TaskFocusTimer task={task} />
        <TaskRotaCheckCard task={task} />
        <TaskDetailsCard task={task} />

        {task.list && <NotesSection task={task._id} list={typeof task.list === 'object' ? task.list : null} />}

        <TaskActions task={task} />
      </ScrollView>
      <TaskSettingsSheet task={task} visible={showSettings} isOwner={!!isOwner} onClose={() => setShowSettings(false)} onGone={() => navigation.goBack()} />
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
});
