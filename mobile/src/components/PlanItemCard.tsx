import React from 'react';
import {
  View,
  Text,
  Pressable,
} from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card, Checkbox } from '@indy-kitty/ui-primitives';
import {
  type Task,
  type DailyPlanItem,
  type List,
  type User,
  type CheerChip,
} from '@indy-kitty/shared';
import { CheerChips } from './circle/CheerChips';
import { UserAvatar } from './UserAvatar';
import { TaskTypeIcon } from './TaskTypeIcon';

interface PlanItemCardProps {
  planItem: DailyPlanItem;
  task: Task;
  isCompleted: boolean;
  isCompleting: boolean;
  onStatusChange: (taskId: string) => void;
  onPress: (task: Task) => void;
  onLongPress?: (task: Task) => void;
  onScrollLockChange?: (locked: boolean) => void;
  lists?: List[];
  currentUserId?: string;
  /** Cheers from your circle on this item. */
  cheers?: CheerChip[];
}


export const PlanItemCard: React.FC<PlanItemCardProps> = ({
  planItem,
  task,
  isCompleted,
  isCompleting,
  onStatusChange,
  onPress,
  onLongPress,
  lists = [],
  currentUserId,
  cheers,
}) => {
  const theme = useTheme();

  const owner = typeof task.owner === 'string' ? null : (task.owner as User);
  const isAssignedByOther =
    currentUserId &&
    owner &&
    owner._id !== currentUserId &&
    (task.assignees as (User | string)[]).some((a) =>
      typeof a === 'string' ? a === currentUserId : a._id === currentUserId
    );
  const assignmentStatus = currentUserId ? task.assigneeStatus?.[currentUserId] : undefined;
  const isPending = assignmentStatus === 'pending';

  return (
    <Pressable onLongPress={onLongPress ? () => onLongPress(task) : undefined} delayLongPress={350}>
    <Card variant="outlined">
      <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
        {isAssignedByOther && (
          <View
            style={{
              width: 3,
              borderRadius: 2,
              backgroundColor: isPending
                ? theme.roles.warning
                : theme.roles.accent,
              marginRight: theme.spacing.sm,
              alignSelf: 'stretch',
            }}
          />
        )}

        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
          <Checkbox
            checked={isCompleted}
            onChange={() => onStatusChange(task._id)}
            disabled={isCompleting}
          />
          <Pressable style={{ flex: 1 }} onPress={() => onPress(task)} onLongPress={onLongPress ? () => onLongPress(task) : undefined}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.regular,
                color: theme.roles.text,
                textDecorationLine: isCompleted ? 'line-through' : 'none',
                opacity: isCompleted ? 0.6 : 1,
              }}
            >
              {task.title}
            </Text>
            {isAssignedByOther && owner && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 }}>
                <UserAvatar user={owner} size="small" />
                <Text style={{ fontSize: theme.typography.fontSize.xs, fontFamily: theme.typography.fontFamily.regular, color: theme.roles.textMuted }}>
                  {isPending ? `${owner.name} · Pending acceptance` : `Assigned by ${owner.name}`}
                </Text>
              </View>
            )}
            <CheerChips chips={cheers} />
          </Pressable>

          <View style={{ padding: theme.spacing.xs }}>
            <TaskTypeIcon task={task} lists={lists} color={theme.roles.textMuted} />
          </View>
        </View>
      </View>
    </Card>
    </Pressable>
  );
};
