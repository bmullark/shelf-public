import React, { useEffect, useMemo, useState } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import {
  useAddTaskToWeeklyPlanMutation,
  useRemoveTaskFromWeeklyPlanMutation,
  useUpdateWeeklyPlanItemEstimatedDayMutation,
  type Task,
  type List,
  type WeeklyPlanItem,
  type WeeklyIntent,
} from '@indy-kitty/shared';
import { CategoryTaskPicker, type CategoryId } from '../../CategoryTaskPicker';
import { dayByIndex, FIRST_DAY_INDEX, localWeekStart } from '../days';
import { WeekDayStrip } from '../WeekDayStrip';
import { WeeklyPlanItemRow } from '../WeeklyPlanItemRow';
import { WeeklyPriorityChips } from '../WeeklyPriorityChips';
import { CommittedAssignList } from '../CommittedAssignList';
import { MoveToDaySheet } from '../MoveToDaySheet';
import { DayEventsStrip } from '../../events/DayEventsStrip';
import { TrainingSuggestion } from '../../training/TrainingSuggestion';

interface DayAssignmentStepProps {
  /** Week start (Monday, YYYY-MM-DD). */
  weekStartDate: string;
  items: WeeklyPlanItem[];
  intentions: WeeklyIntent[];
  allTasks: Task[];
  allLists: List[];
  /** Day-of-week index of today if today is in this week, else null. */
  todayIndex: number | null;
}

const resolveTask = (task: Task | string): Task | null => (typeof task === 'string' ? null : task);

/** Final assignment step: pencil tasks and priorities onto specific days. */
export const DayAssignmentStep: React.FC<DayAssignmentStepProps> = ({
  weekStartDate,
  items,
  intentions,
  allTasks,
  allLists,
  todayIndex,
}) => {
  const theme = useTheme();

  const [addTaskToWeeklyPlan] = useAddTaskToWeeklyPlanMutation();
  const [removeTaskFromWeeklyPlan] = useRemoveTaskFromWeeklyPlanMutation();
  const [updateEstimatedDay] = useUpdateWeeklyPlanItemEstimatedDayMutation();

  const [activeDay, setActiveDay] = useState(todayIndex ?? FIRST_DAY_INDEX);
  const [moveMenuTaskId, setMoveMenuTaskId] = useState<string | null>(null);
  const [removingTaskId, setRemovingTaskId] = useState<string | null>(null);
  const [assigningIds, setAssigningIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    setActiveDay(todayIndex ?? FIRST_DAY_INDEX);
  }, [weekStartDate]); // eslint-disable-line react-hooks/exhaustive-deps

  const countByDay = useMemo(() => {
    const counts: Record<number, number> = {};
    items.forEach((item) => {
      if (item.estimatedDay === null) return;
      counts[item.estimatedDay] = (counts[item.estimatedDay] ?? 0) + 1;
    });
    return counts;
  }, [items]);

  const activeDayItems = useMemo(
    () =>
      items
        .filter((item) => item.estimatedDay === activeDay)
        .map((item) => ({ id: item._id, task: resolveTask(item.task) }))
        .filter((x): x is { id: string; task: Task } => x.task !== null),
    [items, activeDay]
  );

  const activeDayName = dayByIndex(activeDay)?.name;
  const activeDate = useMemo(() => {
    const d = localWeekStart(weekStartDate);
    d.setDate(d.getDate() + ((activeDay + 6) % 7));
    return d;
  }, [weekStartDate, activeDay]);
  const activeDayShort = dayByIndex(activeDay)?.short;

  // Committed for the week but not yet on a day — the pool you schedule from.
  const committedUnassigned = useMemo(
    () =>
      items
        .filter((item) => item.estimatedDay === null)
        .map((item) => resolveTask(item.task))
        .filter((t): t is Task => t !== null && t.state !== 'done'),
    [items]
  );

  const committedTaskIds = useMemo(() => {
    const ids = new Set<string>();
    items.forEach((item) => {
      const task = resolveTask(item.task);
      if (task) ids.add(task._id);
    });
    return ids;
  }, [items]);

  const handleAddTask = async (task: Task, _category: CategoryId) => {
    try {
      await addTaskToWeeklyPlan({ taskId: task._id, estimatedDay: activeDay, date: weekStartDate }).unwrap();
    } catch (err) {
      console.error('Failed to add task to weekly plan:', err);
    }
  };

  const handleAssignCommitted = async (taskId: string) => {
    setAssigningIds((prev) => new Set(prev).add(taskId));
    try {
      await updateEstimatedDay({ taskId, estimatedDay: activeDay }).unwrap();
    } catch (err) {
      console.error('Failed to schedule committed task:', err);
    } finally {
      setAssigningIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };

  const handleAssignPriority = async (taskId: string, alreadyInPlan: boolean) => {
    try {
      if (alreadyInPlan) {
        await updateEstimatedDay({ taskId, estimatedDay: activeDay }).unwrap();
      } else {
        await addTaskToWeeklyPlan({ taskId, estimatedDay: activeDay, date: weekStartDate }).unwrap();
      }
    } catch (err) {
      console.error('Failed to assign priority to day:', err);
    }
  };

  const handleRemoveTask = async (taskId: string) => {
    setRemovingTaskId(taskId);
    try {
      await removeTaskFromWeeklyPlan({ taskId }).unwrap();
    } catch (err) {
      console.error('Failed to remove task from weekly plan:', err);
    } finally {
      setRemovingTaskId(null);
    }
  };

  const handleMove = async (taskId: string, day: number) => {
    setMoveMenuTaskId(null);
    try {
      await updateEstimatedDay({ taskId, estimatedDay: day }).unwrap();
    } catch (err) {
      console.error('Failed to move task:', err);
    }
  };

  return (
    <View>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.lg }}>
        Optional. Pick a day, then pencil tasks and priorities onto it. Everything stays flexible; you decide on the day.
      </Text>

      <View style={{ marginBottom: theme.spacing.lg }}>
        <WeekDayStrip
          activeDay={activeDay}
          todayIndex={todayIndex}
          countByDay={countByDay}
          onSelectDay={setActiveDay}
        />
      </View>

      {/* Fixed slots (recurring events) on the selected day. */}
      <DayEventsStrip date={activeDate} />

      {/* Tasks already on the selected day — above the assign heading. */}
      {activeDayItems.length > 0 && (
        <View style={{ gap: theme.spacing.xs, marginBottom: theme.spacing.lg }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textMuted,
              marginBottom: theme.spacing.xs,
            }}
          >
            On {activeDayName} ({activeDayItems.length})
          </Text>
          {activeDayItems.map(({ id, task }) => (
            <WeeklyPlanItemRow
              key={id}
              title={task.title}
              removing={removingTaskId === task._id}
              onMove={() => setMoveMenuTaskId(task._id)}
              onRemove={() => handleRemoveTask(task._id)}
            />
          ))}
        </View>
      )}

      <Text
        style={{
          fontSize: theme.typography.fontSize.base,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: theme.spacing.md,
        }}
      >
        Assign tasks to {activeDayName}
      </Text>

      <TrainingSuggestion
        plannedIds={committedTaskIds}
        actionLabel={`Add to ${activeDayShort ?? 'day'}`}
        onAdd={(session) => handleAddTask(session, 'workout')}
      />

      {/* Committed for the week, no day yet — tap to drop onto the active day. */}
      <CommittedAssignList
        tasks={committedUnassigned}
        dayShort={activeDayShort}
        pendingIds={assigningIds}
        onAssign={handleAssignCommitted}
      />

      <WeeklyPriorityChips
        intentions={intentions}
        items={items}
        allTasks={allTasks}
        committedTaskIds={committedTaskIds}
        onAssign={handleAssignPriority}
      />

      <CategoryTaskPicker
        addedTaskIds={committedTaskIds}
        addedTitles={new Set()}
        onAddTask={handleAddTask}
        onAddByTitle={() => {}}
        allTasks={allTasks}
        allLists={allLists}
        onRequestClose={() => {}}
      />

      <MoveToDaySheet
        visible={moveMenuTaskId !== null}
        activeDay={activeDay}
        onClose={() => setMoveMenuTaskId(null)}
        onSelectDay={(day) => moveMenuTaskId && handleMove(moveMenuTaskId, day)}
      />
    </View>
  );
};
