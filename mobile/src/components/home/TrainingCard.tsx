import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { useTrainingProgramme } from '../../hooks/useTrainingProgramme';
import { shouldShowTrainingCard } from '../../utils/trainingProgramme';
import { TrainingHeader } from '../training/TrainingHeader';

interface TrainingCardProps {
  /** Ids of the lists behind today's plan items; a planned session hides the card. */
  plannedListIds: Set<string>;
}

/**
 * A programme a coach has just assigned and the client hasn't started yet.
 * Tapping opens it; once the client trains from it, sessions live on the plan
 * and this card stays away. (Coach "time to train" nudges: planned, see
 * docs/future/trainer-workout-nudge.md.)
 */
export const TrainingCard: React.FC<TrainingCardProps> = ({ plannedListIds }) => {
  const theme = useTheme();
  const { programme, coachName, nextSession, isResuming, lastCompleted, openProgramme } = useTrainingProgramme();

  if (
    !programme ||
    !shouldShowTrainingCard({
      coachName,
      hasTrained: Boolean(lastCompleted),
      isResuming,
      isPlannedToday: plannedListIds.has(programme._id),
    })
  ) {
    return null;
  }

  return (
    <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg }}>
      <Card variant="outlined">
        <TrainingHeader
          eyebrow="New programme"
          title={programme.name}
          coachName={coachName}
          onPress={openProgramme}
          accessibilityLabel={`Open programme ${programme.name}`}
        />
        {nextSession && (
          <Text style={{ marginTop: theme.spacing.sm, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            First up: <Text style={{ color: theme.roles.text }}>{nextSession.title}</Text>
          </Text>
        )}
      </Card>
    </View>
  );
};
