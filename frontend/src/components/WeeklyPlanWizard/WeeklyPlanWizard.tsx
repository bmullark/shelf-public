import { useState, useEffect, useMemo } from 'react';
import {
  useGetThisWeekPlanQuery,
  useAddTaskToWeeklyPlanMutation,
  useRemoveTaskFromWeeklyPlanMutation,
  useUpdateWeeklyPlanItemEstimatedDayMutation,
  useSearchTasksAndListsQuery,
  useConfirmWeeklyPlanMutation,
} from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';
import { WeekSchedule, DaySchedule } from '../Events';
import { buttonClass, cx } from '../ui';
import styles from './WeeklyPlanWizard.module.css';

interface WeeklyPlanWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

const DAYS_OF_WEEK = [
  { index: 0, name: 'Sunday', short: 'Sun' },
  { index: 1, name: 'Monday', short: 'Mon' },
  { index: 2, name: 'Tuesday', short: 'Tue' },
  { index: 3, name: 'Wednesday', short: 'Wed' },
  { index: 4, name: 'Thursday', short: 'Thu' },
  { index: 5, name: 'Friday', short: 'Fri' },
  { index: 6, name: 'Saturday', short: 'Sat' },
];

const localMonday = (now: Date): Date => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
};

export const WeeklyPlanWizard = ({ isOpen, onClose }: WeeklyPlanWizardProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedDay, setSelectedDay] = useState<number>(0);

  const { data: weeklyPlanData, refetch } = useGetThisWeekPlanQuery();
  const { data: searchData } = useSearchTasksAndListsQuery(debouncedSearch, {
    skip: debouncedSearch.length < 2,
  });

  const [addTaskToWeeklyPlan] = useAddTaskToWeeklyPlanMutation();
  const [removeTaskFromWeeklyPlan] = useRemoveTaskFromWeeklyPlanMutation();
  const [updateEstimatedDay] = useUpdateWeeklyPlanItemEstimatedDayMutation();
  const [confirmWeeklyPlan, { isLoading: isConfirming }] = useConfirmWeeklyPlanMutation();

  const weeklyPlan = weeklyPlanData?.plan;
  const searchResults = searchData || { tasks: [], lists: [] };
  // Recurring events are scheduled (see "This week's schedule"), not added as tasks.
  const searchTasks = searchResults.tasks.filter((t) => !t.eventSchedule);
  const weekStart = useMemo(() => localMonday(new Date()), []);
  const selectedDate = useMemo(() => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + ((selectedDay + 6) % 7));
    return d;
  }, [weekStart, selectedDay]);
  const committedTaskIds = useMemo(
    () => new Set((weeklyPlan?.items ?? []).map((i) => (typeof i.task === 'string' ? i.task : i.task._id))),
    [weeklyPlan]
  );

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Set default selected day to today
  useEffect(() => {
    if (isOpen) {
      const today = new Date();
      setSelectedDay(today.getUTCDay());
    }
  }, [isOpen]);

  const handleAddTask = async (taskId: string) => {
    try {
      await addTaskToWeeklyPlan({ taskId, estimatedDay: selectedDay }).unwrap();
      await refetch();
      setSearchQuery('');
    } catch (error) {
      console.error('Failed to add task:', error);
    }
  };

  const handleRemoveTask = async (taskId: string) => {
    try {
      await removeTaskFromWeeklyPlan({ taskId }).unwrap();
      await refetch();
    } catch (error) {
      console.error('Failed to remove task:', error);
    }
  };

  const handleChangeDay = async (taskId: string, newDay: number) => {
    try {
      await updateEstimatedDay({ taskId, estimatedDay: newDay }).unwrap();
      await refetch();
    } catch (error) {
      console.error('Failed to update day:', error);
    }
  };

  const handleDone = async () => {
    try {
      await confirmWeeklyPlan().unwrap();
    } catch (error) {
      console.error('Failed to confirm weekly plan:', error);
    }
    onClose();
  };

  if (!isOpen) return null;

  const tasksByDay: { [key: number]: Task[] } = {};
  DAYS_OF_WEEK.forEach((day) => {
    tasksByDay[day.index] = [];
  });

  if (weeklyPlan?.items) {
    weeklyPlan.items.forEach((item) => {
      const task = typeof item.task === 'string' ? null : item.task;
      // Items committed with no specific day (estimatedDay null) aren't shown in
      // this day-bucketed web view.
      if (task && item.estimatedDay !== null && tasksByDay[item.estimatedDay]) {
        tasksByDay[item.estimatedDay].push(task);
      }
    });
  }

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Edit Weekly Plan</h2>
          <button className={styles.closeButton} onClick={onClose}>
            ×
          </button>
        </div>

        <div className={styles.content}>
          {/* Recurring events this week: cancel / move one, commit prep */}
          <WeekSchedule weekStart={weekStart} committedTaskIds={committedTaskIds} />

          {/* Day Selector */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Select Day</h3>
            <div className={styles.daySelector}>
              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day.index}
                  className={`${styles.dayButton} ${
                    selectedDay === day.index ? styles.dayButtonActive : ''
                  }`}
                  onClick={() => setSelectedDay(day.index)}
                >
                  <span className={styles.dayName}>{day.short}</span>
                </button>
              ))}
            </div>
          </div>

          <DaySchedule date={selectedDate} title={`Fixed slots on ${DAYS_OF_WEEK[selectedDay].name}`} />

          {/* Current Tasks for Selected Day */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>
              {DAYS_OF_WEEK[selectedDay].name} Tasks ({tasksByDay[selectedDay].length})
            </h3>
            {tasksByDay[selectedDay].length > 0 ? (
              <div className={styles.taskList}>
                {tasksByDay[selectedDay].map((task) => (
                  <div key={task._id} className={styles.taskItem}>
                    <span className={styles.taskTitle}>{task.title}</span>
                    <div className={styles.taskActions}>
                      <select
                        className={styles.dayDropdown}
                        value={selectedDay}
                        onChange={(e) => handleChangeDay(task._id, parseInt(e.target.value))}
                      >
                        {DAYS_OF_WEEK.map((day) => (
                          <option key={day.index} value={day.index}>
                            {day.short}
                          </option>
                        ))}
                      </select>
                      <button
                        className={styles.removeButton}
                        onClick={() => handleRemoveTask(task._id)}
                        title="Remove from weekly plan"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.emptyMessage}>No tasks scheduled for this day</p>
            )}
          </div>

          {/* Search and Add Tasks */}
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Add Tasks</h3>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search for tasks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {debouncedSearch.length >= 2 && (
              <div className={styles.searchResults}>
                {searchTasks.length > 0 ? (
                  searchTasks.map((task) => (
                    <div key={task._id} className={styles.searchItem}>
                      <span className={styles.searchItemTitle}>{task.title}</span>
                      <button
                        className={styles.addButton}
                        onClick={() => handleAddTask(task._id)}
                      >
                        + Add
                      </button>
                    </div>
                  ))
                ) : (
                  <p className={styles.noResults}>No results found</p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={styles.footer}>
          <button className={cx(buttonClass({ variant: 'primary' }), styles.doneButton)} onClick={handleDone} disabled={isConfirming}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
