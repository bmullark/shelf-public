import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type Announcements,
  type DragStartEvent,
} from '@dnd-kit/core';
import { BOARD_COLUMNS, boardStateOf, subListOf, tasksByState, useUpdateTaskMutation, type NoteCounts, type Task, type TaskState } from '@indy-kitty/shared';
import { BoardColumn } from './BoardColumn';
import { CardBody } from './BoardCard';
import { ListCardHead } from './BoardListCard';
import styles from './ProjectBoard.module.css';

/** Space picks a card up and drops it; Enter stays free to open the task. */
const SPACE_TO_DRAG = { start: ['Space'], cancel: ['Escape'], end: ['Space'] };

const titleOf = (data: { current?: { task?: Task } }) => data.current?.task?.title ?? 'Task';
const columnOf = (id: unknown) => BOARD_COLUMNS.find((c) => c.state === id)?.label ?? 'nowhere';

const ANNOUNCEMENTS: Announcements = {
  onDragStart: ({ active }) => `Picked up ${titleOf(active.data)}. Use arrow keys to move, Space to drop.`,
  onDragOver: ({ active, over }) => (over ? `${titleOf(active.data)} is over ${columnOf(over.id)}.` : `${titleOf(active.data)} is not over a column.`),
  onDragEnd: ({ active, over }) => (over ? `Moved ${titleOf(active.data)} to ${columnOf(over.id)}.` : `${titleOf(active.data)} dropped.`),
  onDragCancel: ({ active }) => `Cancelled. ${titleOf(active.data)} was not moved.`,
};

const overlayBody = (task: Task) => {
  const list = subListOf(task);
  return list ? <ListCardHead task={task} list={list} /> : <CardBody task={task} />;
};

interface ProjectBoardProps {
  tasks: Task[];
  noteCounts?: NoteCounts;
  onAdd?: () => void;
}

/** To do · In progress · Done columns; dragging a card between columns changes its state. */
export const ProjectBoard = ({ tasks, noteCounts = {}, onAdd }: ProjectBoardProps) => {
  const [updateTask] = useUpdateTaskMutation();
  const [moved, setMoved] = useState<Record<string, TaskState>>({});
  const [dragging, setDragging] = useState<Task | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { keyboardCodes: SPACE_TO_DRAG }),
  );

  useEffect(() => setMoved({}), [tasks]);

  const columns = useMemo(
    () => tasksByState(tasks.map((t) => (moved[t._id] ? { ...t, state: moved[t._id], boardPinned: true } : t))),
    [tasks, moved],
  );

  const onDragStart = ({ active }: DragStartEvent) => setDragging((active.data.current?.task as Task) ?? null);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const task = active.data.current?.task as Task | undefined;
    const state = over?.id as TaskState | undefined;
    if (!task || !state || (moved[task._id] ?? boardStateOf(task)) === state) return;
    setMoved((m) => ({ ...m, [task._id]: state }));
    // A list dragged to a column stays there, whatever its items do.
    updateTask({ id: task._id, data: subListOf(task) ? { state, boardPinned: true } : { state } })
      .unwrap()
      .catch(() => setMoved(({ [task._id]: _undo, ...rest }) => rest));
  };

  return (
    <DndContext sensors={sensors} accessibility={{ announcements: ANNOUNCEMENTS }} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className={styles.board}>
        {BOARD_COLUMNS.map((c) => (
          <BoardColumn
            key={c.state}
            state={c.state}
            label={c.label}
            tasks={columns[c.state]}
            noteCounts={noteCounts}
            onAdd={c.state === 'todo' ? onAdd : undefined}
          />
        ))}
      </div>
      <DragOverlay>{dragging && <div className={styles.overlay}>{overlayBody(dragging)}</div>}</DragOverlay>
    </DndContext>
  );
};
