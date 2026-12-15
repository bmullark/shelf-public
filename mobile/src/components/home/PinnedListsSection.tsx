import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Accordion, Checkbox } from '@indy-kitty/ui-primitives';
import { type Task } from '@indy-kitty/shared';
import {
  Pin,
  Plus,
  Info,
  List as ListIcon,
  ShoppingCart,
  Dumbbell,
  GraduationCap,
  Briefcase,
  Trash2,
} from 'lucide-react-native';

export type PinnedList = { _id: string; name: string; type?: string; color?: number; tasks: Task[] };

interface PinnedListsSectionProps {
  pinnedLists: PinnedList[];
  updatingListTasks: Set<string>;
  onToggleTask: (task: Task) => void;
  onOpenAddItem: (list: { _id: string; name: string }) => void;
  onOpenTaskDetail: (taskId: string) => void;
  onClearCompleted: (list: PinnedList) => void;
  clearingListId?: string | null;
}

/** Space above the pinned lists; Plan Your Day uses it to sit midway between them and the events. */
export const PINNED_SECTION_TOP = 50;

/** Pinned lists on the Today screen, grouped by list type into collapsible accordions. */
export const PinnedListsSection: React.FC<PinnedListsSectionProps> = ({
  pinnedLists,
  updatingListTasks,
  onToggleTask,
  onOpenAddItem,
  onOpenTaskDetail,
  onClearCompleted,
  clearingListId = null,
}) => {
  const theme = useTheme();

  if (pinnedLists.length === 0) return null;

  const TYPE_META: Record<string, { label: string; icon: React.ReactNode }> = {
    standard: { label: 'General', icon: <ListIcon size={16} color={theme.roles.textMuted} /> },
    shopping: { label: 'Shopping', icon: <ShoppingCart size={16} color={theme.roles.textMuted} /> },
    workout: { label: 'Workout', icon: <Dumbbell size={16} color={theme.roles.textMuted} /> },
    learning: { label: 'Learning', icon: <GraduationCap size={16} color={theme.roles.textMuted} /> },
    project: { label: 'Projects', icon: <Briefcase size={16} color={theme.roles.textMuted} /> },
  };

  const groups = new Map<string, PinnedList[]>();
  const typeOrder: string[] = [];
  for (const list of pinnedLists) {
    const t = list.type || 'standard';
    if (!groups.has(t)) {
      groups.set(t, []);
      typeOrder.push(t);
    }
    groups.get(t)!.push(list);
  }

  return (
    <View style={{ padding: theme.spacing.lg, paddingTop: PINNED_SECTION_TOP }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.lg }}>
        <Pin size={24} color={theme.roles.accentText} />
      </View>
      <View style={{ gap: theme.spacing.xl }}>
        {typeOrder.map((type) => {
          const meta = TYPE_META[type] || { label: type, icon: <ListIcon size={16} color={theme.roles.textMuted} /> };
          const groupLists = groups.get(type)!;
          return (
            <View key={type}>
              {typeOrder.length > 1 && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.sm }}>
                  {meta.icon}
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xs,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.textMuted,
                      textTransform: 'uppercase',
                      letterSpacing: 0.8,
                    }}
                  >
                    {meta.label}
                  </Text>
                </View>
              )}
              <View style={{ gap: theme.spacing.md }}>
                {groupLists.map((list) => {
                  const doneCount = list.tasks.filter((t) => t.state === 'done').length;
                  return (
                    <Accordion
                      key={list._id}
                      title={`${list.name} (${doneCount}/${list.tasks.length})`}
                      titleStyle={{ fontFamily: theme.typography.fontFamily.bold }}
                    >
                      <View style={{ gap: theme.spacing.sm }}>
                        {list.tasks.map((task) => {
                          const isUpdating = updatingListTasks.has(task._id);
                          return (
                            <View
                              key={task._id}
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: theme.spacing.lg,
                                minHeight: 44,
                                paddingVertical: theme.spacing.sm,
                              }}
                            >
                              <Checkbox
                                checked={task.state === 'done'}
                                onChange={() => onToggleTask(task)}
                                disabled={isUpdating}
                                size="medium"
                              />
                              <Pressable style={{ flex: 1 }} onPress={() => onToggleTask(task)}>
                                <Text
                                  style={{
                                    fontSize: theme.typography.fontSize.base,
                                    fontFamily: theme.typography.fontFamily.regular,
                                    color: theme.roles.text,
                                    textDecorationLine: task.state === 'done' ? 'line-through' : 'none',
                                    opacity: task.state === 'done' ? 0.6 : 1,
                                  }}
                                >
                                  {task.title}
                                </Text>
                              </Pressable>
                              {task.description && (
                                <Pressable onPress={() => onOpenTaskDetail(task._id)} style={{ padding: theme.spacing.xs }}>
                                  <Info size={18} color={theme.roles.textMuted} />
                                </Pressable>
                              )}
                            </View>
                          );
                        })}

                        {doneCount > 0 && (
                          <Pressable
                            onPress={() => onClearCompleted(list)}
                            disabled={clearingListId === list._id}
                            accessibilityRole="button"
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: theme.spacing.sm,
                              paddingVertical: theme.spacing.sm,
                              opacity: clearingListId === list._id ? 0.5 : 1,
                            }}
                          >
                            <Trash2 size={16} color={theme.roles.textMuted} />
                            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                              Clear completed ({doneCount})
                            </Text>
                          </Pressable>
                        )}

                        {/* Add Item Button */}
                        <Pressable
                          onPress={() => onOpenAddItem(list)}
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: theme.spacing.sm,
                            paddingVertical: theme.spacing.sm,
                            paddingHorizontal: theme.spacing.md,
                            backgroundColor: theme.roles.surface,
                            borderRadius: theme.borderRadius.md,
                            borderWidth: theme.shape.borderWidth,
                            borderColor: theme.roles.borderStrong,
                            borderStyle: 'dashed',
                            marginTop: theme.spacing.sm,
                          }}
                        >
                          <Plus size={16} color={theme.roles.accentText} />
                          <Text
                            style={{
                              fontSize: theme.typography.fontSize.sm,
                              color: theme.roles.accentText,
                              fontFamily: theme.typography.fontFamily.semibold,
                            }}
                          >
                            Add Item
                          </Text>
                        </Pressable>
                      </View>
                    </Accordion>
                  );
                })}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
