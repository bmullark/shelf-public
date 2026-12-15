import { useEffect, useMemo, useState } from 'react';
import {
  listMovePatch,
  taskMovePatch,
  useGetCalendarQuery,
  useUpdateListMutation,
  useUpdateTaskMutation,
  type CalendarMoveItem,
  type CalendarRange,
} from '@indy-kitty/shared';

const keyOf = (item: CalendarMoveItem) => (item.kind === 'task' ? `task-${item.task._id}` : `list-${item.list._id}`);

/**
 * The calendar for `range`, plus `move` for drag-to-reschedule. A move shows at once and
 * rolls back if the server refuses it (e.g. a list you can't edit).
 */
export function useMovableCalendar(range: CalendarRange) {
  const { data, isFetching } = useGetCalendarQuery(range);
  const [updateTask] = useUpdateTaskMutation();
  const [updateList] = useUpdateListMutation();
  const [moves, setMoves] = useState<Record<string, number>>({});

  useEffect(() => setMoves({}), [data]);

  const calendar = useMemo(
    () => ({
      lists: (data?.lists ?? []).map((l) => (moves[`list-${l._id}`] ? { ...l, ...listMovePatch(l, moves[`list-${l._id}`]) } : l)),
      tasks: (data?.tasks ?? []).map((t) => (moves[`task-${t._id}`] ? { ...t, ...taskMovePatch(t, moves[`task-${t._id}`]) } : t)),
      occurrences: data?.occurrences ?? [],
    }),
    [data, moves],
  );

  const move = (item: CalendarMoveItem, days: number) => {
    const key = keyOf(item);
    const save =
      item.kind === 'task'
        ? updateTask({ id: item.task._id, data: taskMovePatch(item.task, days) })
        : updateList({ id: item.list._id, data: listMovePatch(item.list, days) });
    setMoves((m) => ({ ...m, [key]: days }));
    save.unwrap().catch(() => setMoves(({ [key]: _undo, ...rest }) => rest));
  };

  return { calendar, isFetching, move };
}
