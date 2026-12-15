import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TaskListAccordion } from '../TaskListAccordion';
import type { Task, List } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './PlanDayWizard.module.css';

interface Suggestion {
  task: Task;
  list: { _id: string; name: string; type?: string } | null;
  daysSinceCompletion: number | null;
  lastCompletedAt: string | null;
  intent?: { targetCount: number; completedThisWeek: number; remaining: number } | null;
  suggestedOwner?: { _id: string; name: string } | null;
  fromWeeklyPlan?: boolean;
}

interface SearchResults {
  tasks: Task[];
  lists: List[];
}

interface AddTasksStepProps {
  suggestions: Suggestion[];
  searchQuery: string;
  debouncedSearch: string;
  searchResults: SearchResults;
  onSearchChange: (query: string) => void;
  onAddTask: (taskId: string) => void;
  onAddList: (listId: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export const AddTasksStep = ({
  suggestions,
  searchQuery,
  debouncedSearch,
  searchResults,
  onSearchChange,
  onAddTask,
  onAddList: _onAddList,
  onBack,
  onNext,
}: AddTasksStepProps) => {
  // Look up the ranking metadata (weekly-intent progress, turn-taking owner) for
  // a task so it can be surfaced as a small hint even though tasks are grouped
  // by list for display.
  const suggestionByTask = new Map(suggestions.map((s) => [s.task._id, s]));
  const renderHint = (taskId: string) => {
    const s = suggestionByTask.get(taskId);
    if (!s) return null;
    const parts: string[] = [];
    if (s.intent && s.intent.remaining > 0) {
      parts.push(`${s.intent.remaining} left this week`);
    }
    if (s.suggestedOwner) {
      parts.push(`your turn: ${s.suggestedOwner.name}`);
    }
    if (parts.length === 0) return null;
    return <span className={styles.suggestionHint}>{parts.join(' · ')}</span>;
  };

  const [expandedSuggestionLists, setExpandedSuggestionLists] = useState<Set<string>>(new Set());
  const [expandedSearchLists, setExpandedSearchLists] = useState<Set<string>>(new Set());
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  const [selectedListIds, setSelectedListIds] = useState<Set<string>>(new Set());

  // Separate suggestions into weekly plan and other suggestions
  const weeklyPlanSuggestions = suggestions.filter((s) => s.fromWeeklyPlan);
  const otherSuggestions = suggestions.filter((s) => !s.fromWeeklyPlan);

  // Process weekly plan suggestions
  const weeklyPlanIndividualTasks = weeklyPlanSuggestions.filter((s) => !s.list);
  const weeklyPlanTasksWithLists = weeklyPlanSuggestions.filter((s) => s.list);
  const weeklyPlanListGroups = new Map<string, { list: { _id: string; name: string; type?: string }, tasks: Task[] }>();
  weeklyPlanTasksWithLists.forEach((suggestion) => {
    if (!suggestion.list) return;
    const listId = suggestion.list._id;
    if (!weeklyPlanListGroups.has(listId)) {
      weeklyPlanListGroups.set(listId, { list: suggestion.list, tasks: [] });
    }
    weeklyPlanListGroups.get(listId)!.tasks.push(suggestion.task);
  });
  const weeklyPlanGroupedLists = Array.from(weeklyPlanListGroups.values());
  const showWeeklyPlanSection = weeklyPlanIndividualTasks.length > 0 || weeklyPlanGroupedLists.length > 0;

  // Process other suggestions
  const individualTasks = otherSuggestions.filter((s) => !s.list).slice(0, 5);
  const tasksWithLists = otherSuggestions.filter((s) => s.list);

  // Group tasks by list
  const listGroups = new Map<string, { list: { _id: string; name: string; type?: string }, tasks: Task[] }>();
  tasksWithLists.forEach((suggestion) => {
    if (!suggestion.list) return;
    const listId = suggestion.list._id;
    if (!listGroups.has(listId)) {
      listGroups.set(listId, { list: suggestion.list, tasks: [] });
    }
    listGroups.get(listId)!.tasks.push(suggestion.task);
  });

  const groupedLists = Array.from(listGroups.values()).slice(0, 5);
  const showIndividualTasks = individualTasks.length > 0;

  const toggleSuggestionList = (listId: string) => {
    setExpandedSuggestionLists((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(listId)) {
        newSet.delete(listId);
      } else {
        newSet.add(listId);
      }
      return newSet;
    });
  };

  const toggleSearchList = (listId: string) => {
    setExpandedSearchLists((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(listId)) {
        newSet.delete(listId);
      } else {
        newSet.add(listId);
      }
      return newSet;
    });
  };

  const toggleTaskSelection = (taskId: string) => {
    setSelectedTaskIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(taskId)) {
        newSet.delete(taskId);
      } else {
        newSet.add(taskId);
      }
      return newSet;
    });
  };

  const toggleListSelection = (listId: string) => {
    setSelectedListIds((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(listId)) {
        newSet.delete(listId);
      } else {
        newSet.add(listId);
      }
      return newSet;
    });
  };

  const toggleGroupSelection = (listId: string, tasks: Task[]) => {
    // If list has no tasks, toggle the list itself
    if (tasks.length === 0) {
      toggleListSelection(listId);
      return;
    }

    // If list has tasks, toggle all tasks
    const taskIds = tasks.map((t) => t._id);
    const allSelected = taskIds.every((id) => selectedTaskIds.has(id));

    setSelectedTaskIds((prev) => {
      const newSet = new Set(prev);
      if (allSelected) {
        // Unselect all
        taskIds.forEach((id) => newSet.delete(id));
      } else {
        // Select all
        taskIds.forEach((id) => newSet.add(id));
      }
      return newSet;
    });
  };

  const handleNext = async () => {
    // Add all selected tasks
    for (const taskId of selectedTaskIds) {
      await onAddTask(taskId);
    }

    // Add all selected lists
    for (const listId of selectedListIds) {
      await _onAddList(listId);
    }

    onNext();
  };

  return (
    <div className={styles.stepContent}>
      {/* Weekly Plan Suggestions */}
      {showWeeklyPlanSection && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>📅 From Your Weekly Plan</h3>
          <div className={styles.suggestionsList}>
            {/* Show individual tasks without lists */}
            {weeklyPlanIndividualTasks.map((item) => {
              const isSelected = selectedTaskIds.has(item.task._id);
              return (
                <div key={item.task._id} className={styles.suggestionItem}>
                  <label className={styles.taskCheckbox}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTaskSelection(item.task._id)}
                    />
                    <span className={styles.checkmark}></span>
                  </label>
                  <span className={styles.suggestionTitle}>{item.task.title}</span>
                  {renderHint(item.task._id)}
                </div>
              );
            })}

            {/* Show grouped lists */}
            {weeklyPlanGroupedLists.map((group) => {
              const taskIds = group.tasks.map((t) => t._id);
              const selectedCount = taskIds.filter((id) => selectedTaskIds.has(id)).length;
              const allSelected = selectedCount === taskIds.length;
              const someSelected = selectedCount > 0 && selectedCount < taskIds.length;

              return (
                <TaskListAccordion
                  key={group.list._id}
                  listId={group.list._id}
                  listName={group.list.name}
                  listType={group.list.type}
                  items={group.tasks}
                  isExpanded={expandedSuggestionLists.has(group.list._id)}
                  onToggle={() => toggleSuggestionList(group.list._id)}
                  showGroupCheckbox={true}
                  groupCheckboxChecked={allSelected}
                  groupCheckboxIndeterminate={someSelected}
                  onGroupCheckboxChange={() => toggleGroupSelection(group.list._id, group.tasks)}
                  countDisplay={`${selectedCount}/${group.tasks.length} selected`}
                  renderItem={(task) => {
                    const isSelected = selectedTaskIds.has(task._id);
                    return (
                      <div key={task._id} className={styles.suggestionItem}>
                        <label className={styles.taskCheckbox}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleTaskSelection(task._id)}
                          />
                          <span className={styles.checkmark}></span>
                        </label>
                        <span className={styles.suggestionTitle}>{task.title}</span>
                        {renderHint(task._id)}
                      </div>
                    );
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Other Suggested Tasks or Lists */}
      {(showIndividualTasks || groupedLists.length > 0) && (
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>Other Suggestions</h3>
          <div className={styles.suggestionsList}>
            {/* Show individual tasks without lists */}
            {showIndividualTasks && individualTasks.map((item) => {
              const isSelected = selectedTaskIds.has(item.task._id);
              return (
                <div key={item.task._id} className={styles.suggestionItem}>
                  <label className={styles.taskCheckbox}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleTaskSelection(item.task._id)}
                    />
                    <span className={styles.checkmark}></span>
                  </label>
                  <span className={styles.suggestionTitle}>{item.task.title}</span>
                  {renderHint(item.task._id)}
                </div>
              );
            })}

            {/* Show lists as accordions if no individual tasks */}
            {!showIndividualTasks && groupedLists.map((group) => {
              const taskIds = group.tasks.map((t) => t._id);
              const hasNoTasks = group.tasks.length === 0;
              const isListSelected = selectedListIds.has(group.list._id);
              const selectedCount = taskIds.filter((id) => selectedTaskIds.has(id)).length;
              const allSelected = hasNoTasks ? isListSelected : selectedCount === taskIds.length;
              const someSelected = !hasNoTasks && selectedCount > 0 && selectedCount < taskIds.length;

              return (
                <TaskListAccordion
                  key={group.list._id}
                  listId={group.list._id}
                  listName={group.list.name}
                  listType={group.list.type}
                  items={group.tasks}
                  isExpanded={expandedSuggestionLists.has(group.list._id)}
                  onToggle={() => toggleSuggestionList(group.list._id)}
                  showGroupCheckbox={true}
                  groupCheckboxChecked={allSelected}
                  groupCheckboxIndeterminate={someSelected}
                  onGroupCheckboxChange={() => toggleGroupSelection(group.list._id, group.tasks)}
                  countDisplay={hasNoTasks ? (isListSelected ? 'List selected' : 'All tasks complete') : `${selectedCount}/${group.tasks.length} selected`}
                  renderItem={(task) => {
                    const isSelected = selectedTaskIds.has(task._id);
                    return (
                      <div key={task._id} className={styles.suggestionItem}>
                        <label className={styles.taskCheckbox}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleTaskSelection(task._id)}
                          />
                          <span className={styles.checkmark}></span>
                        </label>
                        <span className={styles.suggestionTitle}>{task.title}</span>
                        {renderHint(task._id)}
                      </div>
                    );
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Search */}
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Search Tasks & Lists</h3>
        <input
          type="text"
          className={styles.searchInput}
          placeholder="Search for tasks or lists..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        {debouncedSearch.length >= 2 && (
          <div className={styles.searchResults}>
            {searchResults.tasks.length > 0 && (
              <div className={styles.searchSection}>
                <h4>Tasks</h4>
                {searchResults.tasks.map((task) => {
                  const isSelected = selectedTaskIds.has(task._id);
                  return (
                    <div key={task._id} className={styles.searchItem}>
                      <label className={styles.taskCheckbox}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleTaskSelection(task._id)}
                        />
                        <span className={styles.checkmark}></span>
                      </label>
                      <span>{task.title}</span>
                    </div>
                  );
                })}
              </div>
            )}
            {searchResults.lists.length > 0 && (
              <div className={styles.searchSection}>
                <h4>Lists</h4>
                {searchResults.lists.map((list) => {
                  // Group search tasks by list
                  const listTasks = searchResults.tasks.filter((task) => {
                    const taskList = typeof task.list === 'string' ? task.list : task.list?._id;
                    return taskList === list._id;
                  });

                  const taskIds = listTasks.map((t) => t._id);
                  const hasNoTasks = listTasks.length === 0;
                  const isListSelected = selectedListIds.has(list._id);
                  const selectedCount = taskIds.filter((id) => selectedTaskIds.has(id)).length;
                  const allSelected = hasNoTasks ? isListSelected : (taskIds.length > 0 && selectedCount === taskIds.length);
                  const someSelected = !hasNoTasks && selectedCount > 0 && selectedCount < taskIds.length;

                  // Determine count display based on available vs total tasks
                  let countDisplay: string;
                  if (hasNoTasks) {
                    if (isListSelected) {
                      countDisplay = 'List selected';
                    } else if (list.taskCount && list.taskCount > 0) {
                      // Has tasks but none available (all complete)
                      countDisplay = `${list.taskCount} task${list.taskCount > 1 ? 's' : ''} (all complete)`;
                    } else {
                      countDisplay = 'No tasks';
                    }
                  } else {
                    countDisplay = `${selectedCount}/${listTasks.length} selected`;
                  }

                  return (
                    <TaskListAccordion
                      key={list._id}
                      listId={list._id}
                      listName={list.name}
                      listType={list.type}
                      items={listTasks}
                      isExpanded={expandedSearchLists.has(list._id)}
                      onToggle={() => toggleSearchList(list._id)}
                      showGroupCheckbox={true}
                      groupCheckboxChecked={allSelected}
                      groupCheckboxIndeterminate={someSelected}
                      onGroupCheckboxChange={() => toggleGroupSelection(list._id, listTasks)}
                      countDisplay={countDisplay}
                      renderItem={(task) => {
                        const isSelected = selectedTaskIds.has(task._id);
                        return (
                          <div key={task._id} className={styles.searchItem}>
                            <label className={styles.taskCheckbox}>
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => toggleTaskSelection(task._id)}
                              />
                              <span className={styles.checkmark}></span>
                            </label>
                            <span>{task.title}</span>
                          </div>
                        );
                      }}
                    />
                  );
                })}
              </div>
            )}
            {searchResults.tasks.length === 0 && searchResults.lists.length === 0 && (
              <p className={styles.noResults}>No results found</p>
            )}
          </div>
        )}
      </div>

      {/* Create New Task */}
      <div className={styles.section}>
        <Link to="/tasks/new" className={cx(buttonClass({ variant: 'primary' }), styles.createTaskButton)}>
          + Create New Task
        </Link>
      </div>

      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onBack}>
          Back
        </button>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={handleNext}>
          Preview Day
        </button>
      </div>
    </div>
  );
};
