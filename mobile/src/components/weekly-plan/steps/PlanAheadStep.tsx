import React, { useMemo } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { CalendarClock } from 'lucide-react-native';
import {
  useGetRunUpPromptsQuery,
  useGetTasksQuery,
  type Task,
  type WeeklyPlanItem,
  type WeeklyFocusList,
} from '@indy-kitty/shared';
import { RunUpListCard } from './RunUpListCard';

interface PlanAheadStepProps {
  /** Week start (Monday, YYYY-MM-DD). */
  weekStartDate: string;
  focusLists: WeeklyFocusList[];
  items: WeeklyPlanItem[];
}

const taskListId = (task: Task): string | undefined =>
  !task.list ? undefined : typeof task.list === 'string' ? task.list : task.list._id;

const focusListId = (f: WeeklyFocusList): string =>
  typeof f.list === 'string' ? f.list : f.list._id;

const itemTaskId = (item: WeeklyPlanItem): string | undefined =>
  typeof item.task === 'string' ? item.task : item.task?._id;

/** Step: dated lists with an approaching deadline. Commit loosely (Focus) or
 *  pick specific tasks; both feed the daily planner. */
export const PlanAheadStep: React.FC<PlanAheadStepProps> = ({ weekStartDate, focusLists, items }) => {
  const theme = useTheme();
  const { data: runUpData, isLoading } = useGetRunUpPromptsQuery();
  const { data: tasksData } = useGetTasksQuery();

  const prompts = runUpData?.prompts ?? [];
  const allTasks = useMemo(() => tasksData?.tasks ?? [], [tasksData]);

  const focusIds = useMemo(() => new Set(focusLists.map(focusListId)), [focusLists]);
  const committedTaskIds = useMemo(() => {
    const ids = new Set<string>();
    items.forEach((item) => {
      const id = itemTaskId(item);
      if (id) ids.add(id);
    });
    return ids;
  }, [items]);

  const tasksByList = useMemo(() => {
    const map = new Map<string, Task[]>();
    allTasks.forEach((task) => {
      if (task.state === 'done') return;
      const listId = taskListId(task);
      if (!listId) return;
      if (!map.has(listId)) map.set(listId, []);
      map.get(listId)!.push(task);
    });
    return map;
  }, [allTasks]);

  return (
    <View>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.lg }}>
        Dated lists coming up. Tap <Text style={{ fontFamily: theme.typography.fontFamily.semibold }}>Focus</Text> to keep a
        list on your radar all week, or pick specific tasks to commit to. You can pencil committed tasks onto days in the next
        step.
      </Text>

      {isLoading ? null : prompts.length > 0 ? (
        <View style={{ gap: theme.spacing.sm }}>
          {prompts.map((prompt) => (
            <RunUpListCard
              key={prompt.list._id}
              prompt={prompt}
              listTasks={tasksByList.get(prompt.list._id) ?? []}
              isFocus={focusIds.has(prompt.list._id)}
              committedTaskIds={committedTaskIds}
              weekStartDate={weekStartDate}
            />
          ))}
        </View>
      ) : (
        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.xl, gap: theme.spacing.sm }}>
          <CalendarClock size={32} color={theme.roles.textMuted} />
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
            Nothing on the horizon
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
              textAlign: 'center',
              paddingHorizontal: theme.spacing.lg,
            }}
          >
            Add a deadline to a list and it&apos;ll show up here in the run-up.
          </Text>
        </View>
      )}
    </View>
  );
};
