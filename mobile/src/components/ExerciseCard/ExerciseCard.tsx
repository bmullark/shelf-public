import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Accordion } from '@indy-kitty/ui-primitives';
import type { Task } from '@indy-kitty/shared';
import { History, Repeat, Dumbbell } from 'lucide-react-native';
import { ExerciseParameters } from './ExerciseParameters';
import { ExerciseDetails } from './ExerciseDetails';

interface ExerciseCardProps {
  exercise: Task;
  showTempo?: boolean;
  showRest?: boolean;
  showRPE?: boolean;
  /** When provided, a "Swap" action is rendered inside the expanded body. */
  onSwap?: () => void;
  /** When provided, a "View history" action is rendered inside the expanded body. */
  onViewHistory?: () => void;
}

interface CardActionProps {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}

const CardAction = ({ icon, label, onPress }: CardActionProps) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
      }}
    >
      {icon}
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          color: theme.roles.accentText,
          fontFamily: theme.typography.fontFamily.semibold,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
};

/**
 * A collapsible exercise card. Uses the shared {@link Accordion} primitive so it
 * stays visually consistent with every other accordion in the app. Sets/reps and
 * all details are hidden until the card is expanded.
 */
export const ExerciseCard = ({
  exercise,
  showTempo = true,
  showRest = true,
  showRPE = true,
  onSwap,
  onViewHistory,
}: ExerciseCardProps) => {
  const theme = useTheme();
  const workout = exercise.metadata?.workout;

  if (!workout) return null;

  const muscle = workout.muscleGroups?.[0];
  const meta = muscle ? muscle.charAt(0).toUpperCase() + muscle.slice(1) : undefined;

  return (
    <Accordion
      variant="card"
      title={exercise.title}
      icon={<Dumbbell size={18} color={theme.roles.accentText} />}
      meta={meta}
      // The day overview sits on a secondary background; use the solid primary
      // surface (like the screen's other cards) so the accordion stays legible.
      containerStyle={{ backgroundColor: theme.roles.bg }}
    >
      <View style={{ gap: theme.spacing.lg }}>
        <ExerciseParameters workout={workout} showTempo={showTempo} showRest={showRest} showRPE={showRPE} />

        <ExerciseDetails exercise={exercise} workout={workout} showTempo={showTempo} />

        {(onSwap || onViewHistory) && (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: theme.spacing.md,
              borderTopWidth: theme.shape.borderWidth,
              borderTopColor: theme.colors.neutral[200],
              paddingTop: theme.spacing.sm,
            }}
          >
            {onSwap && (
              <CardAction
                icon={<Repeat size={14} color={theme.roles.accentText} />}
                label="Swap"
                onPress={onSwap}
              />
            )}
            {onViewHistory && (
              <CardAction
                icon={<History size={14} color={theme.roles.accentText} />}
                label="View history"
                onPress={onViewHistory}
              />
            )}
          </View>
        )}
      </View>
    </Accordion>
  );
};
