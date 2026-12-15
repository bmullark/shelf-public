import { useState, useEffect } from 'react';
import {
  useGetTodayPlanQuery,
  useGetPlanSuggestionsQuery,
  usePushTaskDeadlineMutation,
  useCloseTaskMutation,
  useRemoveTaskFromPlanMutation,
  useAddTaskToPlanMutation,
  useAddListToPlanMutation,
  useConfirmPlanMutation,
  useSearchTasksAndListsQuery,
} from '@indy-kitty/shared';
import { DueTodayStep } from './DueTodayStep';
import { AddTasksStep } from './AddTasksStep';
import { PreviewStep } from './PreviewStep';
import type { Task, DailyPlanItem } from '@indy-kitty/shared';
import { DaySchedule, EventPrepPrompts } from '../Events';
import { ChoreSuggestions } from './ChoreSuggestions';
import styles from './PlanDayWizard.module.css';

interface PlanDayWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

type WizardStep = 'due-today' | 'add-tasks' | 'preview';

export const PlanDayWizard = ({ isOpen, onClose }: PlanDayWizardProps) => {
  const [step, setStep] = useState<WizardStep>('due-today');
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [today] = useState(() => new Date());

  const { data: planData, refetch: refetchPlan } = useGetTodayPlanQuery();
  const { data: suggestionsData } = useGetPlanSuggestionsQuery();
  const { data: searchData } = useSearchTasksAndListsQuery(debouncedSearch, {
    skip: debouncedSearch.length < 2,
  });

  const [pushTaskDeadline] = usePushTaskDeadlineMutation();
  const [closeTask] = useCloseTaskMutation();
  const [removeTask] = useRemoveTaskFromPlanMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [addListToPlan] = useAddListToPlanMutation();
  const [confirmPlan] = useConfirmPlanMutation();

  const plan = planData?.plan;
  const suggestions = suggestionsData?.suggestions || [];
  const searchResults = searchData || { tasks: [], lists: [] };

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Initialize selected tasks from plan
  useEffect(() => {
    if (plan && step === 'due-today') {
      const taskIds = plan.items
        .map((item) => {
          const task = typeof item.task === 'string' ? null : item.task;
          return task?._id;
        })
        .filter((id): id is string => id !== null && id !== undefined);
      setSelectedTaskIds(new Set(taskIds));
    }
  }, [plan, step]);

  const getTask = (item: DailyPlanItem): Task | null => {
    if (typeof item.task === 'string') return null;
    return item.task as Task;
  };

  const toggleGroup = (groupId: string) => {
    setExpandedGroups((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  };

  const handleToggleListGroup = (items: DailyPlanItem[]) => {
    const taskIds = items
      .map((item) => {
        const task = getTask(item);
        return task?._id;
      })
      .filter((id): id is string => id !== undefined);

    // Check if all tasks are selected
    const allSelected = taskIds.every((id) => selectedTaskIds.has(id));

    setSelectedTaskIds((prev) => {
      const newSet = new Set(prev);
      if (allSelected) {
        // Unselect all
        taskIds.forEach((id) => newSet.delete(id));
      } else {
        // Select all
        taskIds.forEach((id) => newSet.add(id));
      }
      return newSet;
    });
  };

  const handlePushTask = async (taskId: string, action: 'tomorrow' | 'next_week') => {
    try {
      await pushTaskDeadline({ taskId, action }).unwrap();
      setSelectedTaskIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
      refetchPlan();
    } catch (err) {
      console.error('Failed to push task:', err);
    }
  };

  const handleCloseTask = async (taskId: string) => {
    try {
      await closeTask(taskId).unwrap();
      setSelectedTaskIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(taskId);
        return newSet;
      });
      refetchPlan();
    } catch (err) {
      console.error('Failed to close task:', err);
    }
  };

  const handleToggleTask = (taskId: string) => {
    setSelectedTaskIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const handleAddTask = async (taskId: string) => {
    try {
      await addTaskToPlan({ taskId }).unwrap();
      setSelectedTaskIds((prev) => new Set(prev).add(taskId));
      refetchPlan();
    } catch (err) {
      console.error('Failed to add task:', err);
    }
  };

  const handleAddList = async (listId: string) => {
    try {
      await addListToPlan({ listId }).unwrap();
      refetchPlan();
    } catch (err) {
      console.error('Failed to add list:', err);
    }
  };

  const handleNextStep = async () => {
    if (step === 'due-today') {
      // Remove unselected tasks from plan
      if (plan) {
        const unselectedTasks = plan.items
          .map(getTask)
          .filter((task): task is Task => task !== null && !selectedTaskIds.has(task._id));

        for (const task of unselectedTasks) {
          await removeTask({ taskId: task._id }).unwrap();
        }
        await refetchPlan();
      }
      setStep('add-tasks');
    } else if (step === 'add-tasks') {
      setStep('preview');
    }
  };

  const handleConfirm = async () => {
    try {
      await confirmPlan().unwrap();
      refetchPlan();
      onClose();
    } catch (err) {
      console.error('Failed to confirm plan:', err);
    }
  };

  const handleEdit = () => {
    setStep('add-tasks');
  };

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>
            {step === 'due-today' && 'Due Today'}
            {step === 'add-tasks' && 'Add Tasks'}
            {step === 'preview' && 'Preview Your Day'}
          </h2>
          <button className={styles.closeButton} onClick={onClose}>
            ×
          </button>
        </div>

        <div className={styles.content}>
          {step === 'due-today' && (
            <>
              <DaySchedule date={today} title="Today's schedule" />
              <EventPrepPrompts anchor={today} addedTaskIds={selectedTaskIds} onAdd={handleAddTask} />
              <ChoreSuggestions addedTaskIds={selectedTaskIds} onAdd={handleAddTask} />
            </>
          )}
          {step === 'due-today' && (
            <DueTodayStep
              plan={plan}
              selectedTaskIds={selectedTaskIds}
              expandedGroups={expandedGroups}
              onToggleTask={handleToggleTask}
              onToggleListGroup={handleToggleListGroup}
              onToggleGroup={toggleGroup}
              onPushTask={handlePushTask}
              onCloseTask={handleCloseTask}
              onNext={handleNextStep}
            />
          )}

          {step === 'add-tasks' && (
            <AddTasksStep
              suggestions={suggestions}
              searchQuery={searchQuery}
              debouncedSearch={debouncedSearch}
              searchResults={searchResults}
              onSearchChange={setSearchQuery}
              onAddTask={handleAddTask}
              onAddList={handleAddList}
              onBack={() => setStep('due-today')}
              onNext={handleNextStep}
            />
          )}

          {step === 'preview' && (
            <PreviewStep
              plan={plan}
              onEdit={handleEdit}
              onConfirm={handleConfirm}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default PlanDayWizard;
