import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import {
  useAddTaskToPlanMutation,
  useCreateTaskMutation,
  useGetTasksQuery,
  useGetListsQuery,
  type Task,
} from '@indy-kitty/shared';
import { X } from 'lucide-react-native';
import {
  CategoryTaskPicker,
  type SelectedTask,
  type CategoryId,
} from './CategoryTaskPicker';
import { PlannedTodaySummary } from './PlannedTodaySummary';


interface AddToShelfSheetProps {
  visible: boolean;
  onClose: () => void;
  date: string; // YYYY-MM-DD
}

export const AddToShelfSheet: React.FC<AddToShelfSheetProps> = ({ visible, onClose, date }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [addedTaskIds, setAddedTaskIds] = useState<Set<string>>(new Set());
  const [addedTitles, setAddedTitles] = useState<Set<string>>(new Set());
  const [selectedTasks, setSelectedTasks] = useState<SelectedTask[]>([]);

  const { data: tasksData } = useGetTasksQuery();
  const { data: listsData } = useGetListsQuery();
  const [addTaskToPlan] = useAddTaskToPlanMutation();
  const [createTask] = useCreateTaskMutation();

  const allTasks = tasksData?.tasks || [];
  const allLists = listsData?.lists || [];

  const handleAddTask = async (task: Task, category: CategoryId) => {
    try {
      await addTaskToPlan({ taskId: task._id, date }).unwrap();
      setAddedTaskIds(new Set([...addedTaskIds, task._id]));
      setSelectedTasks((prev) => [...prev, { task, category }]);
    } catch (err) {
      console.error('Failed to add task to shelf:', err);
    }
  };

  const handleAddByTitle = async (title: string, category: CategoryId) => {
    const existing = allTasks.find((t) => t.title.toLowerCase() === title.toLowerCase());
    if (existing) {
      await handleAddTask(existing, category);
    } else {
      try {
        const { task } = await createTask({ title }).unwrap();
        await addTaskToPlan({ taskId: task._id, date }).unwrap();
        setAddedTaskIds((prev) => new Set([...prev, task._id]));
        setAddedTitles((prev) => new Set([...prev, title]));
        setSelectedTasks((prev) => [...prev, { task, category }]);
      } catch (err) {
        console.error('Failed to add task to shelf:', err);
      }
    }
  };

  const handleClose = () => {
    setAddedTaskIds(new Set());
    setAddedTitles(new Set());
    setSelectedTasks([]);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
        {/* Header */}
        <View
          style={{
            padding: theme.spacing.lg,
            paddingTop: insets.top + theme.spacing.lg,
            borderBottomWidth: theme.shape.borderWidth,
            borderBottomColor: theme.colors.neutral[200],
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.xl,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
            }}
          >
            Add to shelf
          </Text>
          <Pressable onPress={handleClose}>
            <X size={24} color={theme.roles.textMuted} />
          </Pressable>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
          <PlannedTodaySummary
            existingTasks={[]}
            selectedTasks={selectedTasks}
            onRemoveTask={(id) =>
              setSelectedTasks((prev) => prev.filter((st) => st.task._id !== id))
            }
          />

          <CategoryTaskPicker
            addedTaskIds={addedTaskIds}
            addedTitles={addedTitles}
            onAddTask={handleAddTask}
            onAddByTitle={handleAddByTitle}
            allTasks={allTasks}
            allLists={allLists}
            onRequestClose={handleClose}
          />
        </ScrollView>

        {/* Footer */}
        <View
          style={{
            padding: theme.spacing.lg,
            borderTopWidth: theme.shape.borderWidth,
            borderTopColor: theme.colors.neutral[200],
            gap: theme.spacing.sm,
          }}
        >
          <Pressable
            onPress={handleClose}
            style={{
              paddingVertical: theme.spacing.md,
              backgroundColor: theme.roles.accent,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textOnAccent,
              }}
            >
              Done
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
