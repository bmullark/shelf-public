import React, { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Star, ChevronDown, ChevronRight } from 'lucide-react-native';
import {
  useAddFocusListToWeeklyPlanMutation,
  useRemoveFocusListFromWeeklyPlanMutation,
  useAddTaskToWeeklyPlanMutation,
  useRemoveTaskFromWeeklyPlanMutation,
  type RunUpPrompt,
  type Task,
} from '@indy-kitty/shared';
import { RunUpTaskPicker } from './RunUpTaskPicker';

interface RunUpListCardProps {
  prompt: RunUpPrompt;
  /** Incomplete tasks belonging to this list. */
  listTasks: Task[];
  isFocus: boolean;
  committedTaskIds: Set<string>;
  /** Week start (Monday, YYYY-MM-DD) — scopes mutations to the shown week. */
  weekStartDate: string;
}

const whenLabel = (p: RunUpPrompt): string => {
  if (p.daysUntil <= 1) return 'tomorrow';
  if (p.daysUntil < 7) return `in ${p.daysUntil} days`;
  if (p.weeksUntil <= 1) return 'in 1 week';
  return `in ${p.weeksUntil} weeks`;
};

/** One dated list in the "Plan ahead" step: a loose focus toggle plus an
 *  expandable picker for committing specific tasks. */
export const RunUpListCard: React.FC<RunUpListCardProps> = ({
  prompt,
  listTasks,
  isFocus,
  committedTaskIds,
  weekStartDate,
}) => {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [focusPending, setFocusPending] = useState(false);
  const [pendingTaskIds, setPendingTaskIds] = useState<Set<string>>(new Set());

  const [addFocusList] = useAddFocusListToWeeklyPlanMutation();
  const [removeFocusList] = useRemoveFocusListFromWeeklyPlanMutation();
  const [addTask] = useAddTaskToWeeklyPlanMutation();
  const [removeTask] = useRemoveTaskFromWeeklyPlanMutation();

  const listId = prompt.list._id;
  const committedCount = listTasks.filter((t) => committedTaskIds.has(t._id)).length;

  const toggleFocus = async () => {
    setFocusPending(true);
    try {
      if (isFocus) {
        await removeFocusList({ listId }).unwrap();
      } else {
        await addFocusList({ listId, date: weekStartDate }).unwrap();
      }
    } catch (err) {
      console.error('Failed to toggle focus list:', err);
    } finally {
      setFocusPending(false);
    }
  };

  const toggleTask = async (task: Task) => {
    setPendingTaskIds((prev) => new Set(prev).add(task._id));
    try {
      if (committedTaskIds.has(task._id)) {
        await removeTask({ taskId: task._id }).unwrap();
      } else {
        await addTask({ taskId: task._id, estimatedDay: null, date: weekStartDate }).unwrap();
      }
    } catch (err) {
      console.error('Failed to toggle committed task:', err);
    } finally {
      setPendingTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(task._id);
        return next;
      });
    }
  };

  return (
    <Card variant="outlined">
      <View style={{ gap: theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
              numberOfLines={1}
            >
              {prompt.list.name}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              {whenLabel(prompt)}
              {committedCount > 0 ? ` · ${committedCount} committed` : ''}
            </Text>
          </View>
          <Pressable
            onPress={toggleFocus}
            disabled={focusPending}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: theme.borderRadius.sm,
              backgroundColor: isFocus ? theme.roles.accent : theme.roles.surface,
            }}
          >
            {focusPending ? (
              <ActivityIndicator size="small" color={isFocus ? theme.roles.textOnAccent : theme.roles.accent} />
            ) : (
              <Star
                size={14}
                color={isFocus ? theme.roles.textOnAccent : theme.roles.textMuted}
                fill={isFocus ? theme.roles.textOnAccent : 'transparent'}
              />
            )}
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: isFocus ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              Focus
            </Text>
          </Pressable>
        </View>

        <Pressable
          onPress={() => setExpanded((v) => !v)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
          hitSlop={6}
        >
          {expanded ? (
            <ChevronDown size={16} color={theme.roles.accentText} />
          ) : (
            <ChevronRight size={16} color={theme.roles.accentText} />
          )}
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText, fontFamily: theme.typography.fontFamily.medium }}>
            Pick tasks to commit
          </Text>
        </Pressable>

        {expanded && (
          <RunUpTaskPicker
            tasks={listTasks}
            committedTaskIds={committedTaskIds}
            pendingTaskIds={pendingTaskIds}
            onToggle={toggleTask}
          />
        )}
      </View>
    </Card>
  );
};
