import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { dayKey, RECURRENCE_OPTIONS } from '@indy-kitty/shared';
import { Repeat, Users, Clock } from 'lucide-react-native';
import { UserAvatar } from '../UserAvatar';
import { ChipGroup, DateField, FormSection, SelectField, TextField } from '../form';
import { useTaskForm } from './TaskFormContext';

const PRIORITIES = [1, 2, 3, 4, 5].map((p) => ({ value: p, label: String(p) }));

const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Second wizard step: what kind of task, when, who and how much, and where it's filed.
 *  Reads all state from {@link useTaskForm}; pickers live in `sheets/`. */
export const TaskDetailsStep: React.FC = () => {
  const theme = useTheme();
  const {
    patch, typeId, getSelectedTypeName, isListType, isWorkoutType, listId, selectedItems, workoutLists, items,
    getSelectedListName, subListId, lists, deadline, formatDate, recurrence, assignees, priority, effort,
  } = useTaskForm();

  const workoutLabel = listId
    ? (workoutLists.find((w) => w._id === listId)?.name ?? 'Selected workout')
    : selectedItems.length > 0
      ? 'Custom workout'
      : null;

  return (
    <View>
      <FormSection title="What kind">
        <SelectField label="Type" value={typeId ? getSelectedTypeName() : null} placeholder="Plain task" onPress={() => patch({ showTypeModal: true })} />
        {isListType && isWorkoutType && (
          <SelectField label="Workout" value={workoutLabel} placeholder="Choose workout" onPress={() => patch({ showWorkoutSelectionModal: true })} />
        )}
        {isListType && !isWorkoutType && items.length > 0 && (
          <SelectField
            label="Items"
            value={selectedItems.length ? `${selectedItems.length} item${selectedItems.length > 1 ? 's' : ''} selected` : null}
            placeholder="Select items"
            onPress={() => patch({ showItemsModal: true })}
          />
        )}
        {!isListType && (
          <SelectField
            label="List"
            value={listId ? getSelectedListName() : null}
            placeholder="None (optional)"
            hint="The list this task belongs to."
            onPress={() => patch({ showListModal: true })}
          />
        )}
      </FormSection>

      <FormSection title="When">
        <DateField
          label="Date"
          value={dayKey(deadline)}
          onChange={(key) => key && patch({ deadline: fromKey(key) })}
          format={(key) => formatDate(fromKey(key))}
          minimumDate={new Date()}
          hint="Tasks for today go straight onto today's plan."
        />
        <SelectField
          label="Repeats"
          value={recurrence ? RECURRENCE_OPTIONS.find((o) => o.value === recurrence)?.label : null}
          placeholder="Not recurring"
          leading={<Repeat size={18} color={theme.roles.textMuted} />}
          onPress={() => patch({ showRecurrenceModal: true })}
        />
      </FormSection>

      <FormSection title="Who and how much">
        <SelectField
          label="Assignees"
          placeholder="No assignees"
          value={assignees.length ? assignees.map((a) => a.name.split(' ')[0]).join(', ') : null}
          leading={assignees.length ? undefined : <Users size={18} color={theme.roles.textMuted} />}
          onPress={() => patch({ showAssigneeModal: true })}
        >
          {assignees.length > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              {assignees.slice(0, 3).map((a) => (
                <UserAvatar key={a._id} user={a} size="small" />
              ))}
              <Text numberOfLines={1} style={{ flex: 1, color: theme.roles.text }}>
                {assignees.length > 3 ? `+${assignees.length - 3} more` : assignees.map((a) => a.name.split(' ')[0]).join(', ')}
              </Text>
            </View>
          ) : undefined}
        </SelectField>
        <ChipGroup
          label="Priority"
          hint="1 is highest. Tap again to clear."
          options={PRIORITIES}
          selected={priority ?? null}
          onSelect={(p) => patch({ priority: priority === p ? undefined : p })}
        />
        <TextField
          label="Effort"
          value={effort}
          onChangeText={(v) => patch({ effort: v })}
          placeholder="0"
          keyboardType="numeric"
          leading={<Clock size={18} color={theme.roles.textMuted} />}
          suffix="min"
        />
      </FormSection>

      <FormSection title="Organise">
        <SelectField
          label="Opens a list"
          value={subListId ? (lists.find((l) => l._id === subListId)?.name ?? 'Selected list') : null}
          placeholder="None (optional)"
          hint="E.g. Wedding website opens the website project. Shows its progress; tap to open it."
          onPress={() => patch({ showSubListModal: true })}
        />
      </FormSection>
    </View>
  );
};
