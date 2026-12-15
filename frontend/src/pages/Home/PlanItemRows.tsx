import { useSelector } from 'react-redux';
import type { DailyPlan, DailyPlanItem } from '@indy-kitty/shared';
import { TaskListAccordion } from '../../components/TaskListAccordion';
import { TaskItemGrouped } from '../../components/TaskItemGrouped';
import { TaskItemUngrouped } from '../../components/TaskItemUngrouped';
import type { RootState } from '../../app/store';
import { groupPlanItems, otherUsersOn, planTask } from './planItems';
import { usePlanCompletion } from './usePlanCompletion';
import { useToggleSet } from './useToggleSet';
import styles from './Home.module.css';

interface PlanItemRowsProps {
  plan?: DailyPlan | null;
  items: DailyPlanItem[];
}

/** Today's planned tasks: several from one list collapse into a group, the rest are single rows. */
export const PlanItemRows = ({ plan, items }: PlanItemRowsProps) => {
  const meId = useSelector((state: RootState) => state.auth.user?._id);
  const { completed, completing, toggle, toggleAll } = usePlanCompletion(plan);
  const expanded = useToggleSet();
  const { groups, singles } = groupPlanItems(items);

  const badgeFor = (item: DailyPlanItem, done: boolean) =>
    item.status === 'in_progress' && !done ? <span className={styles.inProgressBadge}>In Progress</span> : undefined;

  return (
    <>
      {groups.map((group) => {
        const taskIds = group.items.map((i) => planTask(i)?._id).filter((id): id is string => Boolean(id));
        const open = taskIds.filter((id) => !completed.has(id)).length;
        const allDone = open === 0;
        return (
          <TaskListAccordion
            key={group.listId}
            listId={group.listId}
            listName={group.listName}
            listType={group.listType}
            items={group.items}
            isExpanded={expanded.open.has(group.listId)}
            onToggle={() => expanded.toggle(group.listId)}
            showGroupCheckbox
            groupCheckboxChecked={allDone}
            onGroupCheckboxChange={() => toggleAll(taskIds)}
            countDisplay={`${open}/${group.items.length}`}
            allCompleted={allDone}
            renderItem={(item) => {
              const task = planTask(item);
              if (!task) return null;
              const done = completed.has(task._id);
              return (
                <TaskItemGrouped
                  taskId={task._id}
                  title={task.title}
                  isChecked={done}
                  isDisabled={completing.has(task._id)}
                  showLink
                  otherUsers={otherUsersOn(task, meId)}
                  badges={badgeFor(item, done)}
                  onCheckboxChange={() => toggle(task._id)}
                />
              );
            }}
          />
        );
      })}

      {singles.map((item) => {
        const task = planTask(item);
        if (!task) return null;
        const done = completed.has(task._id);
        return (
          <TaskItemUngrouped
            key={item._id}
            taskId={task._id}
            title={task.title}
            isChecked={done}
            isDisabled={completing.has(task._id)}
            showLink
            otherUsers={otherUsersOn(task, meId)}
            badges={badgeFor(item, done)}
            onCheckboxChange={() => toggle(task._id)}
          />
        );
      })}
    </>
  );
};
