import React from 'react';
import { buildUpHint } from '@indy-kitty/shared';
import { TaskSection } from '../list-detail/TaskSection';
import { useEventOverview } from './EventOverviewContext';

/**
 * Build-up: recurring tasks that lead to the event (training runs before a
 * marathon, revision before exams). They're suggested in planning until the event
 * is over. Then the event's one-off tasks.
 */
export const EventTasksSection: React.FC = () => {
  const { sections, noteCounts } = useEventOverview();
  return (
    <>
      <TaskSection title="Build-up" hint={buildUpHint(sections.buildUp)} tasks={sections.buildUp} noteCounts={noteCounts} />
      <TaskSection title="Tasks" tasks={sections.tasks} noteCounts={noteCounts} />
    </>
  );
};
