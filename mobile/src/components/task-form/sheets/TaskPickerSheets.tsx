import React from 'react';
import { SelectModal } from '@indy-kitty/ui-primitives';
import { RECURRENCE_OPTIONS, type RecurrenceType, type TaskType } from '@indy-kitty/shared';
import { ListPickerModal } from '../../ListPickerModal';
import { AssigneePickerModal } from '../../AssigneePickerModal';
import { useTaskForm } from '../TaskFormContext';

const NONE = 'none';

/** Picking a workout list sets the task's type to the workout type when none is chosen yet. */
export const workoutTypeId = (types: TaskType[]): string | undefined =>
  types.find((t) => t.name.toLowerCase().includes('workout'))?._id;

/** Single-choice pickers for the details step: type, completing list, filed list, recurrence, assignees. */
export const TaskPickerSheets: React.FC = () => {
  const {
    types, lists, typeId, listId, subListId, recurrence, assignees,
    showTypeModal, showListModal, showSubListModal, showRecurrenceModal, showAssigneeModal,
    patch,
  } = useTaskForm();

  return (
    <>
      <SelectModal
        visible={showTypeModal}
        onClose={() => patch({ showTypeModal: false })}
        title="Type"
        options={[{ label: 'None', value: NONE }, ...types.map((t) => ({ label: t.name, value: t._id }))]}
        selected={[typeId || NONE]}
        onChange={([v]) => patch({ typeId: v === NONE ? '' : v, showTypeModal: false })}
      />

      <ListPickerModal
        visible={showListModal}
        title="List"
        lists={lists}
        selectedId={listId}
        onCreateNew={() => patch({ showCreateListModal: true })}
        onSelect={(id) => {
          const picked = lists.find((l) => l._id === id);
          const autoType = picked?.type === 'workout' && !typeId ? workoutTypeId(types) : undefined;
          patch({ listId: id, ...(autoType ? { typeId: autoType } : {}) });
        }}
        onClose={() => patch({ showListModal: false })}
      />

      <ListPickerModal
        visible={showSubListModal}
        title="Opens a list"
        lists={lists.filter((l) => l._id !== listId)}
        selectedId={subListId}
        onSelect={(id) => patch({ subListId: id })}
        onClose={() => patch({ showSubListModal: false })}
      />

      <SelectModal
        visible={showRecurrenceModal}
        onClose={() => patch({ showRecurrenceModal: false })}
        title="Repeats"
        options={RECURRENCE_OPTIONS.map((o) => ({ label: o.label, value: o.value ?? NONE }))}
        selected={[recurrence ?? NONE]}
        onChange={([v]) => patch({ recurrence: (v === NONE ? null : v) as RecurrenceType, showRecurrenceModal: false })}
      />

      <AssigneePickerModal
        visible={showAssigneeModal}
        onClose={() => patch({ showAssigneeModal: false })}
        selectedAssignees={assignees}
        onAssigneesChange={(v) => patch({ assignees: v })}
      />
    </>
  );
};
