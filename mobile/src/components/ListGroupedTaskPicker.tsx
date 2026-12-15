import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Accordion } from '@indy-kitty/ui-primitives';
import { CheckSquare, ChevronRight } from 'lucide-react-native';
import type { List, Task } from '@indy-kitty/shared';
import { LIST_CATEGORY_META, type ListTaskGroup } from '../utils/listCategories';

interface ListGroupedTaskPickerProps {
  /** Pre-computed groups (see `groupTasksByList`). */
  groups: ListTaskGroup[];
  /** `add` shows an Add/added control per task; `navigate` makes the whole row tappable. */
  mode: 'add' | 'navigate';
  /** Add mode — tasks already on the plan (shown as ticked, not addable). */
  addedTaskIds?: Set<string>;
  onAddTask?: (task: Task) => void;
  onSelectTask?: (task: Task) => void;
  emptyText?: string;
  /** Which group starts expanded (default: first). */
  initialExpandedKey?: string | null;
}

const ListIconFor: React.FC<{ list: List | null; color: string }> = ({ list, color }) => {
  const Icon = list ? LIST_CATEGORY_META[list.type].icon : LIST_CATEGORY_META.standard.icon;
  return <Icon size={18} color={color} />;
};

/**
 * Renders tasks grouped under their list — an expandable card per list. Shared by the
 * daily-plan category picker, the full "Browse" view, and the "My Tasks" screen so
 * every surface presents tasks the same way (organised into lists, never a flat pool).
 */
export const ListGroupedTaskPicker: React.FC<ListGroupedTaskPickerProps> = ({
  groups,
  mode,
  addedTaskIds,
  onAddTask,
  onSelectTask,
  emptyText = 'No tasks found',
  initialExpandedKey,
}) => {
  const theme = useTheme();
  const [expandedKey, setExpandedKey] = useState<string | null>(
    initialExpandedKey !== undefined ? initialExpandedKey : (groups[0]?.key ?? null),
  );

  if (groups.length === 0) {
    return (
      <Text
        style={{
          fontSize: theme.typography.fontSize.base,
          color: theme.roles.textMuted,
          textAlign: 'center',
          marginTop: theme.spacing.xl,
        }}
      >
        {emptyText}
      </Text>
    );
  }

  const renderTaskRow = (task: Task) => {
    const isAdded = mode === 'add' && !!addedTaskIds?.has(task._id);
    const rowBg = isAdded ? theme.roles.success + '20' : 'transparent';

    const body = (
      <>
        <View style={{ flex: 1, marginRight: theme.spacing.sm }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
            {task.title}
          </Text>
          {task.description ? (
            <Text
              numberOfLines={1}
              style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}
            >
              {task.description}
            </Text>
          ) : null}
        </View>
        {mode === 'navigate' ? (
          <ChevronRight size={18} color={theme.roles.textMuted} />
        ) : isAdded ? (
          <CheckSquare size={18} color={theme.roles.success} />
        ) : (
          <Pressable
            onPress={() => onAddTask?.(task)}
            style={{
              paddingVertical: theme.spacing.xs,
              paddingHorizontal: theme.spacing.md,
              backgroundColor: theme.roles.accent,
              borderRadius: theme.borderRadius.sm,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textOnAccent,
                fontFamily: theme.typography.fontFamily.semibold,
              }}
            >
              Add
            </Text>
          </Pressable>
        )}
      </>
    );

    const rowStyle = {
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      paddingVertical: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingLeft: theme.spacing.xl,
      backgroundColor: rowBg,
      borderBottomWidth: theme.shape.borderWidth,
      borderBottomColor: theme.roles.borderStrong,
    };

    if (mode === 'navigate') {
      return (
        <Pressable key={task._id} onPress={() => onSelectTask?.(task)} style={rowStyle}>
          {body}
        </Pressable>
      );
    }
    return (
      <View key={task._id} style={rowStyle}>
        {body}
      </View>
    );
  };

  return (
    <View style={{ gap: theme.spacing.md }}>
      {groups.map((group) => {
        const isExpanded = expandedKey === group.key;
        return (
          <Accordion
            key={group.key}
            variant="card"
            title={group.label}
            icon={<ListIconFor list={group.list} color={theme.roles.accentText} />}
            meta={`${group.tasks.length} ${group.tasks.length === 1 ? 'task' : 'tasks'}`}
            expanded={isExpanded}
            onToggle={() => setExpandedKey(isExpanded ? null : group.key)}
            // Rows carry their own padding + dividers, so the body goes edge-to-edge.
            contentStyle={{ padding: 0 }}
          >
            {group.tasks.map(renderTaskRow)}
          </Accordion>
        );
      })}
    </View>
  );
};
