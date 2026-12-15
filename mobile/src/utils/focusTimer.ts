import type { Task, TaskType } from '@indy-kitty/shared';

export const FOCUS_ITEM_TYPE = 'focus';
export const DEFAULT_FOCUS_MINUTES = 20;
export const MIN_FOCUS_MINUTES = 5;
export const MAX_FOCUS_MINUTES = 120;
export const FOCUS_STEP_MINUTES = 5;

export const clampFocusMinutes = (minutes: number): number =>
  Math.min(MAX_FOCUS_MINUTES, Math.max(MIN_FOCUS_MINUTES, Math.round(minutes)));

export const formatClock = (totalSeconds: number): string => {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
};

export const isFocusType = (type: TaskType | undefined): boolean =>
  type?.itemType === FOCUS_ITEM_TYPE;

/** Resolves a task's `type` (an id string, or a populated object) against the type list. */
export const isFocusTask = (task: Pick<Task, 'type'>, types: TaskType[]): boolean => {
  const { type } = task;
  if (!type) return false;
  if (typeof type === 'object') return isFocusType(type as TaskType) || isFocusType(types.find((t) => t._id === (type as TaskType)._id));
  return isFocusType(types.find((t) => t._id === type));
};

/** The times offered when making a task a Focus task. */
export const FOCUS_TIME_OPTIONS = [10, 15, 20, 25, 30, 45, 60, 90];
