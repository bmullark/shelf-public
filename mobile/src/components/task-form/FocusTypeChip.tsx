import React from 'react';
import { useTaskForm } from './TaskFormContext';
import { FocusChip } from './FocusChip';
import { isFocusType } from '../../utils/focusTimer';

/** Makes the new task a Focus task with the picked time on its timer. */
export const FocusTypeChip: React.FC = () => {
  const { types, focusMinutes, patch } = useTaskForm();
  const focusType = types.find(isFocusType);
  if (!focusType) return null;
  return <FocusChip minutes={focusMinutes} onChange={(m) => patch({ focusMinutes: m, typeId: m ? focusType._id : '' })} />;
};
