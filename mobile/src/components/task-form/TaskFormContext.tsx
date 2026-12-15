import React, { createContext, useContext, useEffect, useReducer, useMemo, useCallback } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useGetTaskQuery,
  useAddTaskToPlanMutation,
  useGetTypesQuery,
  useGetListsQuery,
  useGetItemTemplatesQuery,
  useCreateListMutation,
  type TaskType,
  type List,
  type User,
} from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import type { TaskFormState } from './types';
import { buildTaskPayload, initialTaskFormState, taskFormReducer, toReviewExercise } from './taskFormState';
import { formatTaskDate as formatDate, isToday as isDeadlineToday } from './taskDates';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'CreateTask'>;
type RouteProps = RouteProp<RootStackParamList, 'CreateTask'>;

export interface TaskFormContextValue extends TaskFormState {
  /** Merge a partial update into the form state. */
  patch: (patch: Partial<TaskFormState>) => void;

  // Server data + derived
  types: TaskType[];
  lists: List[];
  workoutLists: List[];
  items: Array<{ _id: string; title: string; metadata?: { workout?: Record<string, unknown> } }>;
  selectedType: TaskType | undefined;
  isListType: boolean;
  isWorkoutType: boolean;

  // Mode + async flags
  isEdit: boolean;
  isLoading: boolean;
  isUpdating: boolean;
  isCreatingList: boolean;

  // Handlers
  handleItemToggle: (itemId: string) => void;
  handleInstructionChange: (itemId: string, instruction: string) => void;
  handleGoToPreview: () => void;
  handleCreateList: () => Promise<void>;
  handleQuickJob: () => Promise<void>;
  handleSubmit: () => Promise<void>;
  getStepTitle: () => string;
  getSelectedTypeName: () => string;
  getSelectedListName: () => string;
  formatDate: (date: Date) => string;
}

const TaskFormContext = createContext<TaskFormContextValue | null>(null);

/** Owns the whole task-form draft (via useReducer) plus the server data and
 *  submit/edit logic. Steps and pickers consume it through `useTaskForm()`,
 *  so no form state is prop-drilled through the wizard. */
export const TaskFormProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProps>();
  const [state, dispatch] = useReducer(taskFormReducer, initialTaskFormState);
  const patch = useCallback((p: Partial<TaskFormState>) => dispatch({ type: 'patch', patch: p }), []);

  const [createTask, { isLoading }] = useCreateTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [createList, { isLoading: isCreatingList }] = useCreateListMutation();

  const editTaskId = route.params?.taskId;
  const isEdit = Boolean(editTaskId);
  const { data: editTaskData } = useGetTaskQuery(editTaskId as string, { skip: !editTaskId });

  const { data: typesData } = useGetTypesQuery();
  const { data: listsData } = useGetListsQuery();
  const { data: workoutListsData } = useGetListsQuery({ type: 'workout' });
  const types = typesData?.types || [];
  const lists = listsData?.lists || [];
  const workoutLists = workoutListsData?.lists || [];

  const {
    title, description, deadline, typeId, listId, subListId, selectedItems,
    recurrence, assignees, priority, effort, newListName, reviewExercises,
    saveAsWorkoutName, step,
  } = state;

  const selectedType = types.find((t) => t._id === typeId);
  const isListType = selectedType?.format.endsWith('-list') || false;
  const itemTypeName = selectedType?.itemType || '';
  const isWorkoutType = Boolean(
    itemTypeName === 'workout' || selectedType?.name.toLowerCase().includes('workout')
  );

  const { data: itemsData } = useGetItemTemplatesQuery(itemTypeName, {
    skip: !isListType || !itemTypeName,
  });
  const items = itemsData?.items || [];

  // Pre-fill title when launched from a quick item card
  useEffect(() => {
    const { prefillTitle, listId, recurrence, typeId, focusMinutes, startStep } = route.params ?? {};
    if (prefillTitle || listId || recurrence || startStep) {
      patch({
        title: prefillTitle ?? '',
        listId: listId ?? '',
        recurrence: recurrence ?? null,
        ...(typeId && { typeId, focusMinutes: focusMinutes ?? null }),
        ...(startStep && { step: startStep }),
      });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Hydrate the form from an existing task when editing.
  useEffect(() => {
    const task = editTaskData?.task;
    if (!task) return;
    patch({
      title: task.title,
      description: task.description || '',
      deadline: task.deadline ? new Date(Number(task.deadline)) : new Date(),
      typeId: typeof task.type === 'string' ? task.type : task.type?._id || '',
      listId: typeof task.list === 'string' ? task.list : task.list?._id || '',
      subListId: typeof task.subList === 'string' ? task.subList : task.subList?._id || '',
      recurrence: task.recurrence ?? null,
      priority: task.priority,
      effort: task.effort != null ? String(task.effort) : '',
      assignees: (task.assignees || []).filter((a): a is User => typeof a !== 'string'),
    });
  }, [editTaskData]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-select a newly created workout list passed back from WorkoutBuilderScreen
  useEffect(() => {
    const newId = route.params?.newWorkoutListId;
    if (newId) patch({ listId: newId });
  }, [route.params?.newWorkoutListId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset items when type changes
  useEffect(() => {
    if (!isListType) {
      patch({ selectedItems: [] });
      // Don't clear listId – user may have selected it intentionally
    } else if (isWorkoutType) {
      // Switching to workout type: keep listId only if it's already a workout list
      const currentList = lists.find((l) => l._id === listId);
      if (currentList && currentList.type !== 'workout') patch({ listId: '' });
    } else {
      patch({ listId: '' });
    }
  }, [isListType, isWorkoutType]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleItemToggle = (itemId: string) => {
    const isSelected = selectedItems.some((si) => si.id === itemId);
    patch({
      selectedItems: isSelected
        ? selectedItems.filter((item) => item.id !== itemId)
        : [...selectedItems, { id: itemId, instruction: '' }],
    });
  };

  const handleInstructionChange = (itemId: string, instruction: string) => {
    patch({
      selectedItems: selectedItems.map((item) =>
        item.id === itemId ? { ...item, instruction } : item
      ),
    });
  };

  const handleGoToPreview = () => {
    if (isWorkoutType && selectedItems.length > 0) {
      const exercises = selectedItems.map((si) => toReviewExercise(si.id, items.find((i) => i._id === si.id)));
      patch({ reviewExercises: exercises, step: 'preview' });
      return;
    }
    patch({ step: 'preview' });
  };

  const handleCreateList = async () => {
    if (!newListName.trim()) {
      showDialog('Error', 'List name is required');
      return;
    }
    try {
      const result = await createList({ name: newListName.trim() }).unwrap();
      patch({ listId: result.list._id, newListName: '', showCreateListModal: false });
      showDialog('Success', 'List created successfully');
    } catch (error) {
      console.error('Failed to create list:', error);
      showDialog('Error', 'Failed to create list. Please try again.');
    }
  };

  const handleQuickJob = async () => {
    if (!title.trim()) {
      showDialog('Error', 'Title is required');
      return;
    }
    try {
      const taskData: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim() || undefined,
        state: 'todo',
        deadline: deadline.getTime().toString(),
        type: typeId || undefined,
      };
      const result = await createTask(taskData).unwrap();
      if (isDeadlineToday(deadline)) {
        try {
          await addTaskToPlan({ taskId: result.task._id }).unwrap();
        } catch (planErr) {
          console.error('Failed to add task to shelf:', planErr);
        }
      }
      showDialog('Success', 'Task created successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('Failed to create task:', error);
      showDialog('Error', 'Failed to create task. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      showDialog('Error', 'Title is required');
      return;
    }
    try {
      const taskData = buildTaskPayload(state, isWorkoutType);

      // Editing an existing task: update in place, don't create or re-plan.
      if (isEdit && editTaskId) {
        await updateTask({ id: editTaskId, data: taskData }).unwrap();
        showDialog('Success', 'Task updated successfully', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
        return;
      }

      const result = await createTask({ ...taskData, state: 'todo' }).unwrap();
      if (isDeadlineToday(deadline)) {
        try {
          await addTaskToPlan({ taskId: result.task._id }).unwrap();
        } catch (planErr) {
          console.error('Failed to add task to shelf:', planErr);
        }
      }

      if (saveAsWorkoutName.trim() && reviewExercises.length > 0) {
        try {
          patch({ isSavingWorkout: true });
          await createList({ name: saveAsWorkoutName.trim(), type: 'workout' }).unwrap();
        } catch (err) {
          console.error('Failed to save workout list:', err);
        } finally {
          patch({ isSavingWorkout: false });
        }
      }

      showDialog('Success', 'Task created successfully', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      console.error('Failed to save task:', error);
      showDialog('Error', `Failed to ${isEdit ? 'update' : 'create'} task. Please try again.`);
    }
  };

  const getStepTitle = (): string => {
    switch (step) {
      case 'basic-info':
        return isEdit ? 'Edit Task' : 'New Task';
      case 'details':
        return 'Task Details';
      case 'preview':
        return isEdit ? 'Review & Save' : 'Review & Create';
      default:
        return isEdit ? 'Edit Task' : 'New Task';
    }
  };

  const getSelectedTypeName = () => types.find((t) => t._id === typeId)?.name || 'Select type';
  const getSelectedListName = () => lists.find((l) => l._id === listId)?.name || 'Select list';

  const value = useMemo<TaskFormContextValue>(
    () => ({
      ...state,
      patch,
      types,
      lists,
      workoutLists,
      items,
      selectedType,
      isListType,
      isWorkoutType,
      isEdit,
      isLoading,
      isUpdating,
      isCreatingList,
      handleItemToggle,
      handleInstructionChange,
      handleGoToPreview,
      handleCreateList,
      handleQuickJob,
      handleSubmit,
      getStepTitle,
      getSelectedTypeName,
      getSelectedListName,
      formatDate,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, types, lists, workoutLists, items, selectedType, isListType, isWorkoutType, isEdit, isLoading, isUpdating, isCreatingList]
  );

  return <TaskFormContext.Provider value={value}>{children}</TaskFormContext.Provider>;
};

/** Access the shared task-form state + handlers. Must be used within a
 *  {@link TaskFormProvider}. */
export const useTaskForm = (): TaskFormContextValue => {
  const ctx = useContext(TaskFormContext);
  if (!ctx) throw new Error('useTaskForm must be used within a TaskFormProvider');
  return ctx;
};
