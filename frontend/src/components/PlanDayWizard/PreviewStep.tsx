import { useState } from 'react';
import { TaskListAccordion } from '../TaskListAccordion';
import type { DailyPlanItem, Task, List } from '@indy-kitty/shared';
import { buttonClass, cx } from '../ui';
import styles from './PlanDayWizard.module.css';

interface PreviewStepProps {
  plan: {
    items: DailyPlanItem[];
  } | undefined;
  onEdit: () => void;
  onConfirm: () => void;
}

interface GroupedPlanItems {
  listId: string;
  listName: string;
  listType?: string;
  items: DailyPlanItem[];
}

export const PreviewStep = ({ plan, onEdit, onConfirm }: PreviewStepProps) => {
  const [expandedLists, setExpandedLists] = useState<Set<string>>(new Set());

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

  const toggleList = (listId: string) => {
    setExpandedLists((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(listId)) {
        newSet.delete(listId);
      } else {
        newSet.add(listId);
      }
      return newSet;
    });
  };

  // Group plan items by list
  const groupedItems: GroupedPlanItems[] = [];
  const ungroupedItems: DailyPlanItem[] = [];
  const listMap = new Map<string, GroupedPlanItems>();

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

    // Convert map to array, only include groups with multiple items
    listMap.forEach((group) => {
      if (group.items.length > 1) {
        groupedItems.push(group);
      } else {
        // Single items go to ungrouped
        ungroupedItems.push(...group.items);
      }
    });
  }

  return (
    <div className={styles.stepContent}>
      <p className={styles.description}>
        Review your plan for today. You can edit or confirm to finalize.
      </p>
      {plan && plan.items.length > 0 ? (
        <div className={styles.previewList}>
          {/* Grouped items (multiple items from same list) */}
          {groupedItems.map((group) => (
            <TaskListAccordion
              key={group.listId}
              listId={group.listId}
              listName={group.listName}
              listType={group.listType}
              items={group.items}
              isExpanded={expandedLists.has(group.listId)}
              onToggle={() => toggleList(group.listId)}
              countDisplay={`${group.items.length} tasks`}
              renderItem={(item) => {
                const task = getTask(item);
                if (!task) return null;
                return (
                  <div key={item._id} className={styles.previewItem}>
                    <span className={styles.previewTitle}>{task.title}</span>
                  </div>
                );
              }}
            />
          ))}

          {/* Ungrouped items (single items or items without a list) */}
          {ungroupedItems.map((item) => {
            const task = getTask(item);
            if (!task) return null;
            return (
              <div key={item._id} className={styles.previewItem}>
                <span className={styles.previewTitle}>{task.title}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className={styles.emptyMessage}>No tasks in your plan</p>
      )}
      <div className={styles.footer}>
        <button className={cx(buttonClass({ variant: 'secondary' }), styles.secondaryButton)} onClick={onEdit}>
          Edit
        </button>
        <button className={cx(buttonClass({ variant: 'primary' }), styles.primaryButton)} onClick={onConfirm}>
          Confirm Plan
        </button>
      </div>
    </div>
  );
};
