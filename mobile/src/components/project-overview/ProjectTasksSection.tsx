import React from 'react';
import { TaskSection } from '../list-detail/TaskSection';
import { useProjectOverview } from './ProjectOverviewContext';

/** Tasks that stand on their own, outside any list; done ones folded away. */
export const ProjectTasksSection: React.FC = () => {
  const { sections, noteCounts } = useProjectOverview();
  return <TaskSection title="Tasks" tasks={[...sections.open, ...sections.done]} noteCounts={noteCounts} />;
};
