import { useState } from 'react';
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { findExercise } from './programmeBuilderReducer';
import type { DragData, DropData } from './dndIds';
import type { ExerciseLocation } from './types';

/** Wires drag-from-bank (insert) and drag-row (reorder / move section) to the reducer. */
export function useBuilderDnd() {
  const { session, dispatch } = useProgrammeBuilder();
  const [dragging, setDragging] = useState<DragData | null>(null);
  const sensors = useSensors(
    // A small distance keeps plain clicks (select / buttons) from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const targetFor = (overId: string, data: DropData | undefined): ExerciseLocation | null => {
    if (!data) return null;
    if (data.kind === 'section') {
      const section = session.sections.find((s) => s.type === data.section);
      return { section: data.section, index: section?.exercises.length ?? 0 };
    }
    const found = findExercise(session, overId);
    return found ? { section: found.section, index: found.index } : null;
  };

  const onDragStart = (event: DragStartEvent) => setDragging((event.active.data.current as DragData) ?? null);

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDragging(null);
    if (!over) return;
    const to = targetFor(String(over.id), over.data.current as DropData | undefined);
    const drag = active.data.current as DragData | undefined;
    if (!to || !drag) return;
    if (drag.kind === 'bank') dispatch({ type: 'insertExercise', template: drag.template, to });
    else if (active.id !== over.id) dispatch({ type: 'moveExercise', id: String(active.id), to });
  };

  return { sensors, dragging, onDragStart, onDragEnd, onDragCancel: () => setDragging(null) };
}
