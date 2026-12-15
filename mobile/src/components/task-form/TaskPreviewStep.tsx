import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar } from '../UserAvatar';
import { FormSection } from '../form';
import { RECURRENCE_OPTIONS } from '@indy-kitty/shared';
import { useTaskForm } from './TaskFormContext';
import { ReviewExerciseEditor } from './ReviewExerciseEditor';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => {
  const theme = useTheme();
  return (
    <View>
      <Text
        style={{
          fontSize: theme.typography.fontSize.xs,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: theme.spacing.xs,
        }}
      >
        {label}
      </Text>
      {typeof children === 'string' ? (
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text, lineHeight: 22 }}>{children}</Text>
      ) : (
        children
      )}
    </View>
  );
};

/** Final wizard step: read-only summary of the draft plus the inline workout editor.
 *  The create/save action is in the screen's footer. Reads all state from {@link useTaskForm}. */
export const TaskPreviewStep: React.FC = () => {
  const theme = useTheme();
  const { types, lists, typeId, listId, title, description, isWorkoutType, reviewExercises, selectedItems, items, deadline, formatDate, recurrence, assignees, priority, effort } =
    useTaskForm();

  const selectedType = types.find((t) => t._id === typeId);
  const selectedList = lists.find((l) => l._id === listId);
  const itemLines = selectedItems.map((si) => {
    const name = items.find((i) => i._id === si.id)?.title ?? '';
    return si.instruction ? `${name} - ${si.instruction}` : name;
  });

  return (
    <View>
      <FormSection title="Summary" description="Check it over. Go back to change anything.">
        <Row label="Title">{title}</Row>
        {description ? <Row label="Description">{description}</Row> : null}
        {selectedType && <Row label="Type">{selectedType.name}</Row>}
        {selectedList && <Row label="List">{selectedList.name}</Row>}
        {!isWorkoutType && itemLines.length > 0 && <Row label="Items">{itemLines.map((l) => `• ${l}`).join('\n')}</Row>}
        <Row label="When">{formatDate(deadline)}</Row>
        {recurrence && <Row label="Repeats">{RECURRENCE_OPTIONS.find((o) => o.value === recurrence)?.label ?? ''}</Row>}
        {assignees.length > 0 && (
          <Row label="Assignees">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
              {assignees.map((a) => (
                <UserAvatar key={a._id} user={a} size="small" />
              ))}
              <Text style={{ color: theme.roles.text }}>{assignees.map((a) => a.name.split(' ')[0]).join(', ')}</Text>
            </View>
          </Row>
        )}
        {priority != null && <Row label="Priority">{String(priority)}</Row>}
        {effort.trim() ? <Row label="Effort">{`${effort.trim()} min`}</Row> : null}
      </FormSection>

      {isWorkoutType && reviewExercises.length > 0 && (
        <FormSection title={`Exercises (${reviewExercises.length})`}>
          <ReviewExerciseEditor />
        </FormSection>
      )}
    </View>
  );
};
