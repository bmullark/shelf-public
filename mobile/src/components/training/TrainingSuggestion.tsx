import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { List, Task } from '@indy-kitty/shared';
import { useTrainingProgramme } from '../../hooks/useTrainingProgramme';
import { pickNextUnplanned } from '../../utils/trainingProgramme';
import { TrainingPromptCard } from './TrainingPromptCard';

interface TrainingSuggestionProps {
  /** Task ids already planned; the card offers the next session not among them. */
  plannedIds: Set<string>;
  actionLabel: string;
  onAdd: (session: Task, programme: List) => Promise<unknown> | void;
}

/**
 * Planner nudge: "Your training · Next: Session C [Add to Tue]". Walks the
 * programme rotation past sessions already planned and hides once all are.
 */
export const TrainingSuggestion: React.FC<TrainingSuggestionProps> = ({ plannedIds, actionLabel, onAdd }) => {
  const theme = useTheme();
  const { programme, sessions, lastCompleted, coachName } = useTrainingProgramme();
  const session = programme ? pickNextUnplanned(sessions, lastCompleted, plannedIds) : null;
  if (!programme || !session) return null;

  return (
    <TrainingPromptCard
      programmeName={programme.name}
      coachName={coachName}
      actionLabel={actionLabel}
      onAction={() => onAdd(session, programme)}
    >
      Next: <Text style={{ color: theme.roles.text }}>{session.title}</Text>
    </TrainingPromptCard>
  );
};
