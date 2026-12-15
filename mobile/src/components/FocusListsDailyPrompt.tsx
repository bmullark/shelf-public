import React, { useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { Star, ChevronDown, ChevronRight, Plus, Check } from 'lucide-react-native';
import { type Task, type WeeklyFocusList } from '@indy-kitty/shared';

interface FocusListsDailyPromptProps {
  focusLists: WeeklyFocusList[];
  allTasks: Task[];
  addedTaskIds: Set<string>;
  onAdd: (taskId: string) => void;
}

const listInfo = (f: WeeklyFocusList): { id: string; name: string } => {
  if (typeof f.list === 'string') return { id: f.list, name: 'List' };
  return { id: f.list._id, name: f.list.name };
};

const taskListId = (task: Task): string | undefined =>
  !task.list ? undefined : typeof task.list === 'string' ? task.list : task.list._id;

/**
 * Day-by-day prompt for the week's loose focus lists: pick a task from each
 * focus list to do today. Mirrors the weekly "Focus" commitment on the daily side.
 */
export const FocusListsDailyPrompt: React.FC<FocusListsDailyPromptProps> = ({
  focusLists,
  allTasks,
  addedTaskIds,
  onAdd,
}) => {
  const theme = useTheme();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const tasksByList = useMemo(() => {
    const map = new Map<string, Task[]>();
    allTasks.forEach((task) => {
      if (task.state === 'done') return;
      const id = taskListId(task);
      if (!id) return;
      if (!map.has(id)) map.set(id, []);
      map.get(id)!.push(task);
    });
    return map;
  }, [allTasks]);

  if (focusLists.length === 0) return null;

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
        <Star size={18} color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          Focus lists this week
        </Text>
      </View>
      <View style={{ gap: theme.spacing.xs }}>
        {focusLists.map((f) => {
          const { id, name } = listInfo(f);
          const isOpen = expanded.has(id);
          const tasks = tasksByList.get(id) ?? [];
          return (
            <Card key={id} variant="outlined">
              <Pressable
                onPress={() => toggle(id)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
              >
                <Text
                  style={{
                    flex: 1,
                    fontSize: theme.typography.fontSize.base,
                    fontFamily: theme.typography.fontFamily.medium,
                    color: theme.roles.text,
                  }}
                  numberOfLines={1}
                >
                  Pick something from {name}
                </Text>
                {isOpen ? (
                  <ChevronDown size={18} color={theme.roles.textMuted} />
                ) : (
                  <ChevronRight size={18} color={theme.roles.textMuted} />
                )}
              </Pressable>

              {isOpen && (
                <View style={{ marginTop: theme.spacing.sm, gap: theme.spacing.xs }}>
                  {tasks.length === 0 ? (
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, fontStyle: 'italic' }}>
                      Nothing left to do on this list.
                    </Text>
                  ) : (
                    tasks.map((task) => {
                      const added = addedTaskIds.has(task._id);
                      return (
                        <Pressable
                          key={task._id}
                          onPress={() => !added && onAdd(task._id)}
                          disabled={added}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: theme.spacing.sm,
                            paddingVertical: theme.spacing.sm,
                            paddingHorizontal: theme.spacing.md,
                            borderRadius: theme.borderRadius.md,
                            backgroundColor: theme.roles.surface,
                          }}
                        >
                          <Text
                            style={{ flex: 1, fontSize: theme.typography.fontSize.base, color: theme.roles.text }}
                            numberOfLines={1}
                          >
                            {task.title}
                          </Text>
                          {added ? (
                            <Check size={18} color={theme.roles.accentText} />
                          ) : (
                            <Plus size={18} color={theme.roles.textMuted} />
                          )}
                        </Pressable>
                      );
                    })
                  )}
                </View>
              )}
            </Card>
          );
        })}
      </View>
    </View>
  );
};
