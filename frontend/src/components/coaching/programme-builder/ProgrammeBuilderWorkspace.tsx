import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core';
import { uiStyles as ui } from '../../ui';
import { useProgrammeBuilder } from './ProgrammeBuilderProvider';
import { useBuilderDnd } from './useBuilderDnd';
import { BuilderToolbar } from './BuilderToolbar';
import { BankSidebar } from './BankSidebar';
import { SessionCanvas } from './SessionCanvas';
import { ExerciseInspector } from './ExerciseInspector';
import styles from './Builder.module.css';

export const ProgrammeBuilderWorkspace = () => {
  const { isLoading, loadError } = useProgrammeBuilder();
  const dnd = useBuilderDnd();

  if (loadError) return <p className={ui.error}>{loadError}</p>;
  if (isLoading) return <p className={ui.muted}>Loading programme…</p>;

  const dragName = dnd.dragging?.kind === 'bank' ? dnd.dragging.template.title : dnd.dragging?.name;

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={closestCenter}
      onDragStart={dnd.onDragStart}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
    >
      <BuilderToolbar />
      <div className={styles.workspace}>
        <BankSidebar />
        <SessionCanvas />
        <ExerciseInspector />
      </div>
      <DragOverlay dropAnimation={null}>{dragName ? <div className={styles.overlay}>{dragName}</div> : null}</DragOverlay>
    </DndContext>
  );
};
