import React from 'react';
import { Dumbbell, ShoppingCart, GraduationCap, Briefcase, Home, Zap } from 'lucide-react-native';
import type { List } from '@indy-kitty/shared';

export interface TaskIconInput {
  list?: { _id: string; type: string } | string | null;
  listTemplateType?: string | null;
  metadata?: { category?: string } | null;
}

interface TaskTypeIconProps {
  task: TaskIconInput;
  lists?: List[];
  color: string;
  size?: number;
}

function resolveListType(task: TaskIconInput, lists?: List[]): string | undefined {
  if (!task.list) return undefined;
  if (typeof task.list === 'object') return task.list.type;
  return lists?.find((l) => l._id === task.list)?.type;
}

export const TaskTypeIcon: React.FC<TaskTypeIconProps> = ({ task, lists, color, size = 16 }) => {
  const listType = resolveListType(task, lists);

  switch (listType) {
    case 'workout':  return <Dumbbell size={size} color={color} />;
    case 'shopping': return <ShoppingCart size={size} color={color} />;
    case 'learning': return <GraduationCap size={size} color={color} />;
    case 'project':  return <Briefcase size={size} color={color} />;
    default: break;
  }

  if (task.listTemplateType === 'household-chores' || task.metadata?.category === 'chore') {
    return <Home size={size} color={color} />;
  }
  if (task.metadata?.category === 'project-task') {
    return <Briefcase size={size} color={color} />;
  }
  return <Zap size={size} color={color} />;
};
