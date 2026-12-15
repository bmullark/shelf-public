import React, { useMemo, useState } from 'react';
import { View, StyleSheet, ScrollView, Modal } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import {
  useCreateTaskMutation,
  useAddTaskToPlanMutation,
  useRemoveTaskFromPlanMutation,
  useGetTasksQuery,
  useGetListsQuery,
  useGetWeeklyPlanByDateQuery,
  useGetRolloverQuery,
  useRolloverActionMutation,
  useDismissRolloverItemMutation,
  useConfirmPlanMutation,
  type Task,
} from '@indy-kitty/shared';
import { CategoryTaskPicker, type SelectedTask, type CategoryId } from './CategoryTaskPicker';
import { PlannedFromWeekSection } from './PlannedFromWeekSection';
import { CommittedThisWeekSection } from './CommittedThisWeekSection';
import { FocusListsDailyPrompt } from './FocusListsDailyPrompt';
import { PlannedTodaySummary } from './PlannedTodaySummary';
import { RolloverReviewSection } from './daily-plan/RolloverReviewSection';
import type { RolloverChoice } from './daily-plan/RolloverItemCard';
import { QuickAddRow } from './daily-plan/QuickAddRow';
import { DailyWizardHeader, DailyWizardFooter } from './daily-plan/DailyWizardChrome';
import { DayScheduleSection } from './events/DayScheduleSection';
import { EventPrepSection } from './events/EventPrepSection';
import { TrainingSuggestion } from './training/TrainingSuggestion';
import { ChoreSuggestionsSection } from './daily-plan/ChoreSuggestionsSection';

interface DailyPlanWizardProps {
  visible: boolean;
  onClose: () => void;
  date: string; // YYYY-MM-DD format
  existingTasks?: Task[];
}

const localDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const DailyPlanWizard: React.FC<DailyPlanWizardProps> = ({ visible, onClose, date, existingTasks = [] }) => {
  const theme = useTheme();
  const [quickItemTitle, setQuickItemTitle] = useState('');
  const [addedTaskIds, setAddedTaskIds] = useState<Set<string>>(new Set());
  const [selectedTasks, setSelectedTasks] = useState<SelectedTask[]>([]);
  // Every rollover choice is held locally (with Undo) and only committed on finish.
  const [rolloverChoice, setRolloverChoice] = useState<Record<string, RolloverChoice>>({});

  const { data: tasksData } = useGetTasksQuery();
  const { data: listsData } = useGetListsQuery();
  const { data: weeklyPlanData } = useGetWeeklyPlanByDateQuery({ date });
  const { data: rolloverData } = useGetRolloverQuery();
  const [rolloverAction] = useRolloverActionMutation();
  const [dismissRolloverItem] = useDismissRolloverItemMutation();
  const [createTask, { isLoading: isAddingQuick }] = useCreateTaskMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [removeTaskFromPlan] = useRemoveTaskFromPlanMutation();
  const [confirmPlan] = useConfirmPlanMutation();

  // Recurring events are scheduled (shown above), not picked as tasks.
  const allTasks = useMemo(() => (tasksData?.tasks || []).filter((t) => !t.eventSchedule), [tasksData]);
  const allLists = listsData?.lists || [];
  const weeklyItems = weeklyPlanData?.plan?.items ?? [];
  const weeklyFocusLists = weeklyPlanData?.plan?.focusLists ?? [];
  const anchor = useMemo(() => localDate(date), [date]);
  const onPlanIds = new Set([...existingTasks.map((t) => t._id), ...addedTaskIds]);
  const addedTitles = new Set(selectedTasks.map((st) => st.task.title));

  const markAdded = (task: Task, category: CategoryId) => {
    setAddedTaskIds((prev) => new Set(prev).add(task._id));
    setSelectedTasks((prev) => [...prev, { task, category }]);
  };

  const createAndAdd = async (title: string, category: CategoryId) => {
    const { task } = await createTask({ title }).unwrap();
    await addTaskToPlan({ taskId: task._id, date }).unwrap();
    markAdded(task, category);
  };

  // Quick add creates a real (minimal) task and drops it on the day's plan.
  const handleAddQuickItem = async () => {
    const title = quickItemTitle.trim();
    if (!title) return;
    try {
      await createAndAdd(title, 'hobby');
      setQuickItemTitle('');
    } catch (err) {
      console.error('Failed to add quick task:', err);
    }
  };

  const handleAddTask = async (task: Task, category: CategoryId) => {
    try {
      await addTaskToPlan({ taskId: task._id, date }).unwrap();
      markAdded(task, category);
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const handleAddFromWeek = async (taskId: string) => {
    try {
      await addTaskToPlan({ taskId, date }).unwrap();
      setAddedTaskIds((prev) => new Set(prev).add(taskId));
    } catch (err) {
      console.error('Failed to add task from weekly plan:', err);
    }
  };

  const handleRemoveTask = async (taskId: string) => {
    try {
      await removeTaskFromPlan({ taskId, date }).unwrap();
      setAddedTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
      setSelectedTasks((prev) => prev.filter((st) => st.task._id !== taskId));
    } catch (err) {
      console.error('Failed to remove task:', err);
    }
  };

  const handleAddByTitle = async (title: string, category: CategoryId) => {
    const existing = allTasks.find((t) => t.title.toLowerCase() === title.toLowerCase());
    if (existing) return handleAddTask(existing, category);
    try {
      await createAndAdd(title, category);
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const handleFinish = async () => {
    for (const [taskId, choice] of Object.entries(rolloverChoice)) {
      try {
        if (choice === 'dismiss') await dismissRolloverItem({ taskId }).unwrap();
        else await rolloverAction({ taskId, action: choice }).unwrap();
      } catch {
        // non-fatal — skip this one, keep finishing
      }
    }
    try {
      await confirmPlan(date ? { date } : undefined).unwrap();
    } catch {
      // non-fatal — plan still closes
    }
    setAddedTaskIds(new Set());
    setSelectedTasks([]);
    setQuickItemTitle('');
    setRolloverChoice({});
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
        <DailyWizardHeader onClose={onClose} />

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
          <PlannedTodaySummary existingTasks={existingTasks} selectedTasks={selectedTasks} onRemoveTask={handleRemoveTask} />

          {/* Fixed time slots for the day, and "have you prepped?" nudges for upcoming events. */}
          <DayScheduleSection date={anchor} title="Today's schedule" />
          <EventPrepSection anchor={anchor} planDate={date} addedTaskIds={onPlanIds} />

          <TrainingSuggestion
            plannedIds={onPlanIds}
            actionLabel="Add to today"
            onAdd={(session) => handleAddTask(session, 'workout')}
          />

          <ChoreSuggestionsSection addedTaskIds={onPlanIds} onAdd={handleAddFromWeek} />

          <RolloverReviewSection
            items={rolloverData?.items ?? []}
            choices={rolloverChoice}
            onChoose={(taskId, choice) => setRolloverChoice((prev) => ({ ...prev, [taskId]: choice }))}
            onUndo={(taskId) =>
              setRolloverChoice((prev) => {
                const next = { ...prev };
                delete next[taskId];
                return next;
              })
            }
          />

          <PlannedFromWeekSection date={date} addedTaskIds={onPlanIds} onAdd={handleAddFromWeek} />
          <CommittedThisWeekSection items={weeklyItems} addedTaskIds={onPlanIds} onAdd={handleAddFromWeek} />
          <FocusListsDailyPrompt focusLists={weeklyFocusLists} allTasks={allTasks} addedTaskIds={onPlanIds} onAdd={handleAddFromWeek} />

          <QuickAddRow value={quickItemTitle} onChange={setQuickItemTitle} onSubmit={handleAddQuickItem} isAdding={isAddingQuick} />

          <CategoryTaskPicker
            addedTaskIds={addedTaskIds}
            addedTitles={addedTitles}
            onAddTask={handleAddTask}
            onAddByTitle={handleAddByTitle}
            allTasks={allTasks}
            allLists={allLists}
            onRequestClose={handleFinish}
          />
        </ScrollView>

        <DailyWizardFooter onDone={handleFinish} onCancel={onClose} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});
