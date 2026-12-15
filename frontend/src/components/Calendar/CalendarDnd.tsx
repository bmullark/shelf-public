import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
} from '@dnd-kit/core';
import { dayDelta, type CalendarMoveItem } from '@indy-kitty/shared';
import { EventChip } from './EventChip';
import type { ChipModel } from './chipModel';
import styles from './EventChip.module.css';

interface DragData {
  chip: ChipModel;
  fromDay: string;
}

const DragEnabled = createContext(false);

/** Space picks a chip up and drops it; Enter still opens it. */
const SPACE_TO_DRAG = { start: ['Space'], cancel: ['Escape'], end: ['Space'] };

const dayLabel = (key: unknown) =>
  typeof key === 'string' ? new Date(`${key}T12:00`).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) : 'no day';
const chipOf = (data: { current?: unknown }) => (data.current as DragData | undefined)?.chip.label ?? 'Item';

const ANNOUNCEMENTS: Announcements = {
  onDragStart: ({ active }) => `Picked up ${chipOf(active.data)}. Use arrow keys to move, Space to drop.`,
  onDragOver: ({ active, over }) => `${chipOf(active.data)} is over ${dayLabel(over?.id)}.`,
  onDragEnd: ({ active, over }) => (over ? `Moved ${chipOf(active.data)} to ${dayLabel(over.id)}.` : `${chipOf(active.data)} was not moved.`),
  onDragCancel: ({ active }) => `Cancelled. ${chipOf(active.data)} was not moved.`,
};

interface CalendarDndProps {
  onMove: (item: CalendarMoveItem, days: number) => void;
  children: ReactNode;
}

/** Lets chips inside be dragged to another day. Calendars rendered without it stay read-only. */
export const CalendarDnd = ({ onMove, children }: CalendarDndProps) => {
  const [dragging, setDragging] = useState<ChipModel | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { keyboardCodes: SPACE_TO_DRAG }),
  );

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    const data = active.data.current as DragData | undefined;
    if (!data?.chip.move || typeof over?.id !== 'string') return;
    const days = dayDelta(data.fromDay, over.id);
    if (days !== 0) onMove(data.chip.move, days);
  };

  return (
    <DragEnabled.Provider value>
      <DndContext
        sensors={sensors}
        accessibility={{ announcements: ANNOUNCEMENTS }}
        onDragStart={({ active }) => setDragging((active.data.current as DragData | undefined)?.chip ?? null)}
        onDragEnd={onDragEnd}
        onDragCancel={() => setDragging(null)}
      >
        {children}
        <DragOverlay>
          {dragging && <EventChip label={dragging.label} kind={dragging.kind} color={dragging.color} timeLabel={dragging.timeLabel} className={styles.overlay} />}
        </DragOverlay>
      </DndContext>
    </DragEnabled.Provider>
  );
};

/** A day that accepts dropped chips (only inside `CalendarDnd`). */
export const useDayDropTarget = (dayKey: string) => {
  const enabled = useContext(DragEnabled);
  const { setNodeRef, isOver } = useDroppable({ id: dayKey, disabled: !enabled });
  return { ref: setNodeRef, isOver: enabled && isOver };
};

interface CalendarChipProps {
  chip: ChipModel;
  dayKey: string;
  onOpen: () => void;
}

/** A calendar chip: opens on click, and inside `CalendarDnd` drags to another day if it is movable. */
export const CalendarChip = ({ chip, dayKey, onOpen }: CalendarChipProps) => {
  const enabled = useContext(DragEnabled) && !!chip.move;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${chip.id}@${dayKey}`,
    data: { chip, fromDay: dayKey } satisfies DragData,
    disabled: !enabled,
  });
  return (
    <EventChip
      ref={setNodeRef}
      label={chip.label}
      kind={chip.kind}
      color={chip.color}
      timeLabel={chip.timeLabel}
      onClick={onOpen}
      className={isDragging ? styles.dragging : undefined}
      {...(enabled && { ...attributes, ...listeners, role: undefined, tabIndex: undefined })}
    />
  );
};
