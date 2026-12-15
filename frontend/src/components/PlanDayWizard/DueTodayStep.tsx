import { useSelector } from 'react-redux';
import { TaskListAccordion } from '../TaskListAccordion';
import { TaskItemUngrouped } from '../TaskItemUngrouped';
import { TaskActionButtons } from '../TaskActionButtons';
import type { RootState } from '../../app/store';
import type { Task, DailyPlanItem, List, User } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './PlanDayWizard.module.css';

interface GroupedDueTodayItems {
  listId: string;
  listName: string;
  listType?: string;
  items: DailyPlanItem[];
}

interface DueTodayStepProps {
  plan: {
    items: DailyPlanItem[];
  } | undefined;
  selectedTaskIds: Set<string>;
  expandedGroups: Set<string>;
  onToggleTask: (taskId: string) => void;
  onToggleListGroup: (items: DailyPlanItem[]) => void;
  onToggleGroup: (groupId: string) => void;
  onPushTask: (taskId: string, action: 'tomorrow' | 'next_week') => void;
  onCloseTask: (taskId: string) => void;
  onNext: () => void;
}

export const DueTodayStep = ({
  plan,
  selectedTaskIds,
  expandedGroups,
  onToggleTask,
  onToggleListGroup,
  onToggleGroup,
  onPushTask,
  onCloseTask,
  onNext,
}: DueTodayStepProps) => {
  const currentUser = useSelector((state: RootState) => state.auth.user);

  const getTask = (item: DailyPlanItem): Task | null => {
    if (typeof item.task === 'string') return null;
    return item.task as Task;
  };

  const getListInfo = (task: Task): { id: string; name: string; type?: string } | null => {
    if (!task.list) return null;
    if (typeof task.list === 'string') return { id: task.list, name: 'List' };
    const list = task.list as List;
    return { id: list._id, name: list.name, type: list.type };
  };

  const getOtherUsers = (task: Task): Array<{ _id: string; name: string; image_url?: string }> => {
    if (!currentUser) return [];

    const users: Array<{ _id: string; name: string; image_url?: string }> = [];
    const addedUserIds = new Set<string>();

    const owner = typeof task.owner === 'string' ? null : (task.owner as User);
    if (owner && owner._id !== currentUser._id) {
      users.push({ _id: owner._id, name: owner.name, image_url: owner.image_url });
      addedUserIds.add(owner._id);
    }

    task.assignees.forEach((assignee) => {
      const user = typeof assignee === 'string' ? null : (assignee as User);
      if (user && user._id !== currentUser._id && !addedUserIds.has(user._id)) {
        users.push({ _id: user._id, name: user.name, image_url: user.image_url });
        addedUserIds.add(user._id);
      }
    });

    return users;
  };

  // Group items by list
  const groupedItems: GroupedDueTodayItems[] = [];
  const ungroupedItems: DailyPlanItem[] = [];
  const listMap = new Map<string, GroupedDueTodayItems>();

  if (plan) {
    plan.items.forEach((item) => {
      const task = getTask(item);
      if (!task) return;

      const listInfo = getListInfo(task);
      if (listInfo) {
        if (!listMap.has(listInfo.id)) {
          listMap.set(listInfo.id, {
            listId: listInfo.id,
            listName: listInfo.name,
            listType: listInfo.type,
            items: [],
          });
        }
        listMap.get(listInfo.id)!.items.push(item);
      } else {
        ungroupedItems.push(item);
      }
    });

    listMap.forEach((group) => {
      if (group.items.length > 1) {
        groupedItems.push(group);
      } else {
        ungroupedItems.push(...group.items);
      }
    });
  }

  return (
    <div className={styles.stepContent}>
      {plan && plan.items.length > 0 ? (
        <>
          <p className={styles.description}>
            These tasks are due today. Uncheck any you want to reschedule or close.
          </p>
          <div className={styles.tasksList}>
            {/* Grouped items */}
            {groupedItems.map((group) => {
              const isExpanded = expandedGroups.has(group.listId);
              const taskIds = group.items
                .map((item) => getTask(item)?._id)
                .filter((id): id is string => id !== undefined);
              const selectedCount = taskIds.filter((id) => selectedTaskIds.has(id)).length;
              const allSelected = selectedCount === taskIds.length;
              const someSelected = selectedCount > 0 && selectedCount < taskIds.length;

              return (
                <TaskListAccordion
                  key={group.listId}
                  listId={group.listId}
                  listName={group.listName}
                  listType={group.listType}
                  items={group.items}
                  isExpanded={isExpanded}
                  onToggle={() => onToggleGroup(group.listId)}
                  showGroupCheckbox={true}
                  groupCheckboxChecked={allSelected}
                  groupCheckboxIndeterminate={someSelected}
                  onGroupCheckboxChange={() => onToggleListGroup(group.items)}
                  countDisplay={`${selectedCount}/${group.items.length} selected`}
                  renderItem={(item) => {
                    const task = getTask(item);
                    if (!task) return null;
                    const isSelected = selectedTaskIds.has(task._id);
                    const otherUsers = getOtherUsers(task);

                    return (
                      <TaskItemUngrouped
                        key={item._id}
                        taskId={task._id}
                        title={task.title}
                        isChecked={isSelected}
                        showLink={false}
                        otherUsers={otherUsers}
                        onCheckboxChange={onToggleTask}
                        actionButtons={
                          !isSelected && (
                            <TaskActionButtons
                              taskId={task._id}
                              onPushTomorrow={(id) => onPushTask(id, 'tomorrow')}
                              onPushNextWeek={(id) => onPushTask(id, 'next_week')}
                              onClose={onCloseTask}
                            />
                          )
                        }
                      />
                    );
                  }}
                />
              );
            })}

            {/* Ungrouped items */}
            {ungroupedItems.map((item) => {
              const task = getTask(item);
              if (!task) return null;
              const isSelected = selectedTaskIds.has(task._id);
              const otherUsers = getOtherUsers(task);

              return (
                <TaskItemUngrouped
                  key={item._id}
                  taskId={task._id}
                  title={task.title}
                  isChecked={isSelected}
                  showLink={false}
                  otherUsers={otherUsers}
                  onCheckboxChange={onToggleTask}
                  actionButtons={
                    !isSelected && (
                      <TaskActionButtons
                        taskId={task._id}
                        onPushTomorrow={(id) => onPushTask(id, 'tomorrow')}
                        onPushNextWeek={(id) => onPushTask(id, 'next_week')}
                        onClose={onCloseTask}
                      />
                    )
                  }
                />
              );
            })}
          </div>
        </>
      ) : (
        <p className={styles.emptyMessage}>No tasks due today!</p>
      )}
      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={onNext}>
          Next
        </button>
      </div>
    </div>
  );
};
