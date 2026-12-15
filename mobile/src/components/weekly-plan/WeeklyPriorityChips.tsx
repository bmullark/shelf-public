import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check, Plus } from 'lucide-react-native';
import { type WeeklyIntent, type WeeklyPlanItem, type Task } from '@indy-kitty/shared';
import { intentionProgress } from './intentionProgress';

interface WeeklyPriorityChips {
  intentions: WeeklyIntent[];
  items: WeeklyPlanItem[];
  allTasks: Task[];
  committedTaskIds: Set<string>;
  /** Assign one task toward a priority onto the active day. */
  onAssign: (taskId: string, alreadyInPlan: boolean) => void;
}

const listIdOf = (list: WeeklyIntent['list']): string | undefined =>
  !list ? undefined : typeof list === 'string' ? list : list._id;

const intentTaskId = (task: WeeklyIntent['task']): string | undefined =>
  !task ? undefined : typeof task === 'string' ? task : task._id;

const taskListId = (task: Task): string | undefined =>
  !task.list ? undefined : typeof task.list === 'string' ? task.list : task.list._id;

const nameOf = (intent: WeeklyIntent): string => {
  if (intent.list && typeof intent.list === 'object') return intent.list.name;
  return intent.label ?? 'Priority';
};

/** The next task to schedule toward an intention, or null if there's nothing to add. */
const nextTaskFor = (
  intent: WeeklyIntent,
  allTasks: Task[],
  committedTaskIds: Set<string>,
): { taskId: string; alreadyInPlan: boolean } | null => {
  const listId = listIdOf(intent.list);
  if (listId) {
    const task = allTasks.find(
      (t) => taskListId(t) === listId && t.state !== 'done' && !committedTaskIds.has(t._id),
    );
    return task ? { taskId: task._id, alreadyInPlan: false } : null;
  }
  const taskId = intentTaskId(intent.task);
  if (taskId) return { taskId, alreadyInPlan: committedTaskIds.has(taskId) };
  return null;
};

/**
 * Weekly priorities shown on the Days step as counter chips. Each shows how many
 * are still to schedule ("Gym · 2 left"); tapping schedules one onto the active day.
 */
export const WeeklyPriorityChips: React.FC<WeeklyPriorityChips> = ({
  intentions,
  items,
  allTasks,
  committedTaskIds,
  onAssign,
}) => {
  const theme = useTheme();

  if (intentions.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.6,
          marginBottom: theme.spacing.sm,
        }}
      >
        Priorities
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {intentions.map((intent, idx) => {
          const { remaining, target, assigned } = intentionProgress(intent, items);
          const next = nextTaskFor(intent, allTasks, committedTaskIds);
          const done = remaining === 0;
          const canAssign = !done && next !== null;
          return (
            <Pressable
              key={intent._id ?? `${listIdOf(intent.list) ?? intent.label}-${idx}`}
              onPress={() => canAssign && next && onAssign(next.taskId, next.alreadyInPlan)}
              disabled={!canAssign}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 6,
                paddingHorizontal: 10,
                borderRadius: theme.borderRadius.full,
                borderWidth: theme.shape.borderWidth,
                borderColor: done ? theme.roles.accent : theme.colors.neutral[300],
                backgroundColor: done ? theme.roles.accent + '18' : theme.roles.surface,
                opacity: canAssign || done ? 1 : 0.5,
              }}
            >
              {done ? (
                <Check size={14} color={theme.roles.accentText} />
              ) : canAssign ? (
                <Plus size={14} color={theme.roles.accentText} />
              ) : null}
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
                {nameOf(intent)}
              </Text>
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                {assigned}/{target}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
