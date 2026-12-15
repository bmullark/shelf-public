import React, { useState } from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  StyleSheet,
} from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Accordion } from '@indy-kitty/ui-primitives';
import {
  CheckSquare,
  Search,
  Dumbbell,
  Plus,
  X,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import type { Task, List, ListType } from '@indy-kitty/shared';
import {
  orderedCategories,
  listsForCategory,
  groupTasksByList,
  resolveListId,
  LIST_CATEGORY_META,
} from '../utils/listCategories';
import { ListGroupedTaskPicker } from './ListGroupedTaskPicker';

export interface SelectedTask {
  task: Task;
  category: string;
}

/** A picker "category" is just a list type — the taxonomy is shared (see listCategories). */
export type CategoryId = ListType;

const PINNED_HOUSEHOLD = ['Go to the shop', 'Cook dinner'] as const;

export interface CategoryTaskPickerProps {
  addedTaskIds: Set<string>;
  addedTitles: Set<string>;
  onAddTask: (task: Task, category: CategoryId) => void;
  onAddByTitle: (title: string, category: CategoryId) => void;
  allTasks: Task[];
  allLists: List[];
  onRequestClose: () => void;
}

export const CategoryTaskPicker: React.FC<CategoryTaskPickerProps> = ({
  addedTaskIds,
  addedTitles,
  onAddTask,
  onAddByTitle,
  allTasks,
  allLists,
  onRequestClose,
}) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showBrowser, setShowBrowser] = useState(false);
  const [browserCategory, setBrowserCategory] = useState<CategoryId | null>(null);
  const [expandedListId, setExpandedListId] = useState<string | null>(null);

  const listTypeOf = (task: Task): ListType | null => {
    const listId = resolveListId(task.list);
    const list = listId ? allLists.find((l) => l._id === listId) : null;
    return list?.type ?? null;
  };

  const taskCountFor = (type: ListType): number =>
    allTasks.filter((t) => !t.isTemplate && listTypeOf(t) === type).length;

  const workoutLists = allLists.filter((l) => l.type === 'workout');

  // Category shortcuts, synced to the Lists screen taxonomy: show a card per category
  // the user actually has lists in. Household is always offered — it's core to the app
  // and carries the pinned quick-adds even before any household list exists.
  const gridCategories = orderedCategories().filter(
    (c) => c.type === 'household' || allLists.some((l) => l.type === c.type),
  );

  const getWorkoutDaysForList = (listId: string): Task[] =>
    allTasks.filter((t) => !t.isTemplate && resolveListId(t.list) === listId && !t.parent);

  const browserTitle = browserCategory
    ? `${LIST_CATEGORY_META[browserCategory].label}`
    : 'All Tasks';

  const openCategoryBrowser = (categoryId: CategoryId) => {
    setExpandedListId(null);
    setBrowserCategory(categoryId);
    setShowBrowser(true);
  };

  const openFullBrowser = () => {
    setBrowserCategory(null);
    setShowBrowser(true);
  };

  const closeBrowser = () => {
    setShowBrowser(false);
    setBrowserCategory(null);
    setExpandedListId(null);
  };

  const handleGroupedAdd = (task: Task) =>
    onAddTask(task, listTypeOf(task) ?? browserCategory ?? 'standard');

  const renderWorkoutBrowser = () => (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
      {workoutLists.length === 0 ? (
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.textMuted,
            textAlign: 'center',
            marginTop: theme.spacing.xl,
          }}
        >
          No workout programs yet
        </Text>
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          {workoutLists.map((list) => {
            const days = getWorkoutDaysForList(list._id);
            const isExpanded = expandedListId === list._id;
            return (
              <Accordion
                key={list._id}
                variant="card"
                title={list.name}
                icon={<Dumbbell size={18} color={theme.roles.accentText} />}
                meta={`${days.length} ${days.length === 1 ? 'day' : 'days'}`}
                expanded={isExpanded}
                onToggle={() => setExpandedListId(isExpanded ? null : list._id)}
                // Day rows carry their own padding + dividers, so the body goes edge-to-edge.
                contentStyle={{ padding: 0 }}
              >
                {days.map((day) => {
                  const isAdded = addedTaskIds.has(day._id);
                  return (
                    <View
                      key={day._id}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        paddingVertical: theme.spacing.sm,
                        paddingHorizontal: theme.spacing.md,
                        paddingLeft: theme.spacing.xl,
                        backgroundColor: isAdded ? theme.roles.success + '20' : 'transparent',
                        borderBottomWidth: theme.shape.borderWidth,
                        borderBottomColor: theme.roles.borderStrong,
                      }}
                    >
                      <Text
                        style={{
                          flex: 1,
                          fontSize: theme.typography.fontSize.sm,
                          color: theme.roles.text,
                        }}
                      >
                        {day.title}
                      </Text>
                      {isAdded ? (
                        <CheckSquare size={18} color={theme.roles.success} />
                      ) : (
                        <Pressable
                          onPress={() => onAddTask(day, 'workout')}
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
                    </View>
                  );
                })}
              </Accordion>
            );
          })}
        </View>
      )}

      <Pressable
        onPress={() => {
          closeBrowser();
          onRequestClose();
          navigation.navigate('WorkoutBuilder', {});
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          marginTop: theme.spacing.xl,
          padding: theme.spacing.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.accent,
          borderRadius: theme.borderRadius.md,
          borderStyle: 'dashed',
          justifyContent: 'center',
        }}
      >
        <Plus size={18} color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.accentText,
            fontFamily: theme.typography.fontFamily.semibold,
          }}
        >
          Build a new workout
        </Text>
      </Pressable>
    </ScrollView>
  );

  const renderPinnedHouseholdRow = (title: string) => {
    const existing = allTasks.find((t) => t.title.toLowerCase() === title.toLowerCase());
    const isAdded = existing ? addedTaskIds.has(existing._id) : addedTitles.has(title);
    return (
      <View
        key={title}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: theme.spacing.md,
          backgroundColor: isAdded ? theme.roles.success + '20' : theme.roles.surface,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: isAdded ? theme.roles.success : theme.roles.accent,
        }}
      >
        <Text
          style={{
            flex: 1,
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
            marginRight: theme.spacing.sm,
          }}
        >
          {title}
        </Text>
        {isAdded ? (
          <CheckSquare size={20} color={theme.roles.success} />
        ) : (
          <Pressable
            onPress={() => {
              if (existing) onAddTask(existing, 'household');
              else onAddByTitle(title, 'household');
            }}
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
      </View>
    );
  };

  // Non-workout browsers all present tasks grouped under their list (Household adds its
  // pinned quick-add rows on top). A null category = the full "Browse" view across lists.
  const renderTaskBrowser = () => {
    const scopedLists = browserCategory ? listsForCategory(allLists, browserCategory) : allLists;
    const groups = groupTasksByList(scopedLists, allTasks, { includeUnlisted: !browserCategory });

    return (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        {browserCategory === 'household' && (
          <View style={{ gap: theme.spacing.md, marginBottom: theme.spacing.md }}>
            {PINNED_HOUSEHOLD.map((title) => renderPinnedHouseholdRow(title))}
          </View>
        )}
        <ListGroupedTaskPicker
          groups={groups}
          mode="add"
          addedTaskIds={addedTaskIds}
          onAddTask={handleGroupedAdd}
          emptyText="No tasks found"
        />
      </ScrollView>
    );
  };

  return (
    <View>
      {/* Category grid */}
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
          marginBottom: theme.spacing.lg,
        }}
      >
        {gridCategories.map((cat) => {
          const Icon = cat.icon;
          const count = cat.type === 'workout' ? workoutLists.length : taskCountFor(cat.type);
          const countLabel =
            cat.type === 'workout'
              ? `${count} ${count === 1 ? 'programme' : 'programmes'}`
              : `${count} ${count === 1 ? 'task' : 'tasks'}`;
          return (
            <Pressable
              key={cat.type}
              onPress={() => openCategoryBrowser(cat.type)}
              style={{
                width: '48%',
                alignItems: 'center',
                padding: theme.spacing.lg,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.lg,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                gap: theme.spacing.xs,
              }}
            >
              <Icon size={28} color={theme.roles.accentText} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
              >
                {cat.label}
              </Text>
              {count > 0 && (
                <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                  {countLabel}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Browse button */}
      <Pressable
        onPress={openFullBrowser}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          padding: theme.spacing.md,
          backgroundColor: theme.roles.surface,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.borderStrong,
        }}
      >
        <Search size={20} color={theme.roles.text} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            color: theme.roles.text,
            fontFamily: theme.typography.fontFamily.semibold,
          }}
        >
          Browse
        </Text>
      </Pressable>

      {/* Category / task browser modal */}
      <Modal visible={showBrowser} transparent animationType="slide">
        <View style={[styles.overlay, { backgroundColor: theme.roles.scrim }]}>
          <View style={[styles.sheet, { backgroundColor: theme.roles.bg }]}>
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: theme.spacing.lg,
                borderBottomWidth: theme.shape.borderWidth,
                borderBottomColor: theme.colors.neutral[200],
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.lg,
                  fontFamily: theme.typography.fontFamily.bold,
                  color: theme.roles.text,
                }}
              >
                {browserTitle}
              </Text>
              <Pressable onPress={closeBrowser}>
                <X size={24} color={theme.roles.text} />
              </Pressable>
            </View>
            {browserCategory === 'workout' ? renderWorkoutBrowser() : renderTaskBrowser()}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  sheet: {
    flex: 1,
    marginTop: 100,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
});
