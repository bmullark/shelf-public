import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, SelectModal } from '@indy-kitty/ui-primitives';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { useFieldBoxStyle } from '../../form';
import { useTaskForm } from '../TaskFormContext';
import { workoutTypeId } from './TaskPickerSheets';

const ChoiceCard: React.FC<{ title: string; subtitle: string; onPress: () => void }> = ({ title, subtitle, onPress }) => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ ...box, padding: theme.spacing.lg }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        {title}
      </Text>
      <Text style={{ marginTop: theme.spacing.xs, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{subtitle}</Text>
    </Pressable>
  );
};

/** Workout-type tasks: choose an existing programme, or build a one-off session. */
export const TaskWorkoutSheets: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { types, typeId, listId, workoutLists, showWorkoutSelectionModal, showExistingWorkoutsModal, patch } = useTaskForm();

  return (
    <>
      <BottomSheet visible={showWorkoutSelectionModal} onClose={() => patch({ showWorkoutSelectionModal: false })} title="Choose workout">
        <View style={{ gap: theme.spacing.md }}>
          <ChoiceCard
            title="Select existing workout"
            subtitle="Choose from your saved programmes"
            onPress={() => patch({ showWorkoutSelectionModal: false, showExistingWorkoutsModal: true })}
          />
          <ChoiceCard
            title="Build custom workout"
            subtitle="Pick exercises for a one-off session"
            onPress={() => {
              patch({ showWorkoutSelectionModal: false });
              navigation.navigate('WorkoutBuilder', {});
            }}
          />
        </View>
      </BottomSheet>

      <SelectModal
        visible={showExistingWorkoutsModal}
        onClose={() => patch({ showExistingWorkoutsModal: false })}
        title={workoutLists.length ? 'Select workout' : 'No programmes yet: build a custom workout instead'}
        options={workoutLists.map((w) => ({ label: w.name, value: w._id }))}
        selected={listId ? [listId] : []}
        onChange={([id]) => {
          const autoType = !typeId ? workoutTypeId(types) : undefined;
          patch({ listId: id, selectedItems: [], showExistingWorkoutsModal: false, ...(autoType ? { typeId: autoType } : {}) });
        }}
      />
    </>
  );
};
