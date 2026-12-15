import React from 'react';
import { View, Text, ScrollView, TextInput } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Checkbox } from '@indy-kitty/ui-primitives';
import { useFieldBoxStyle } from '../../form';
import { useTaskForm } from '../TaskFormContext';
import { toReviewExercise } from '../taskFormState';

/** Pick items (e.g. exercises) for a list-type task, each with an optional instruction. */
export const TaskItemsSheet: React.FC = () => {
  const theme = useTheme();
  const box = useFieldBoxStyle();
  const { items, selectedItems, step, isWorkoutType, reviewExercises, showItemsModal, patch, handleItemToggle, handleInstructionChange } =
    useTaskForm();

  const done = () => {
    // On the preview step, carry newly picked exercises into the review list.
    if (step === 'preview' && isWorkoutType) {
      const existingIds = new Set(reviewExercises.map((e) => e.id));
      const added = selectedItems
        .filter((si) => !existingIds.has(si.id))
        .map((si) => toReviewExercise(si.id, items.find((i) => i._id === si.id)));
      patch({ showItemsModal: false, reviewExercises: [...reviewExercises, ...added] });
    } else {
      patch({ showItemsModal: false });
    }
  };

  return (
    <BottomSheet visible={showItemsModal} onClose={done} title="Select items">
      <ScrollView style={{ maxHeight: 420 }} keyboardShouldPersistTaps="handled">
        {items.length === 0 ? (
          <Text style={{ padding: theme.spacing.md, textAlign: 'center', color: theme.roles.textMuted }}>No items available for this type</Text>
        ) : (
          items.map((item) => {
            const selected = selectedItems.find((si) => si.id === item._id);
            return (
              <View key={item._id} style={{ paddingVertical: theme.spacing.sm, gap: theme.spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
                  <Checkbox checked={Boolean(selected)} onChange={() => handleItemToggle(item._id)} />
                  <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{item.title}</Text>
                </View>
                {selected && (
                  <TextInput
                    style={{ ...box, fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}
                    placeholder="Add instruction (e.g. 3x12)"
                    placeholderTextColor={theme.roles.textMuted}
                    value={selected.instruction || ''}
                    onChangeText={(text) => handleInstructionChange(item._id, text)}
                  />
                )}
              </View>
            );
          })
        )}
      </ScrollView>
      <View style={{ marginTop: theme.spacing.md }}>
        <Button onPress={done} fullWidth>
          Done
        </Button>
      </View>
    </BottomSheet>
  );
};
