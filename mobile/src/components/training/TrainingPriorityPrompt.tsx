import React from 'react';
import type { List } from '@indy-kitty/shared';
import { useTrainingProgramme } from '../../hooks/useTrainingProgramme';
import { TrainingPromptCard } from './TrainingPromptCard';

interface TrainingPriorityPromptProps {
  /** List ids already set as priorities; the prompt hides once the programme is one. */
  linkedListIds: Set<string | undefined>;
  onAdd: (programme: List, timesPerWeek: number) => void;
}

/** Weekly planner, Priorities step: "Train 3× this week [Add]" for the current programme. */
export const TrainingPriorityPrompt: React.FC<TrainingPriorityPromptProps> = ({ linkedListIds, onAdd }) => {
  const { programme, sessions, coachName } = useTrainingProgramme();
  if (!programme || linkedListIds.has(programme._id)) return null;
  const times = programme.settings?.weeklyQuota || sessions.length || 1;

  return (
    <TrainingPromptCard
      programmeName={programme.name}
      coachName={coachName}
      actionLabel="Add priority"
      onAction={() => onAdd(programme, times)}
    >
      {`Train ${times}× this week`}
    </TrainingPromptCard>
  );
};
