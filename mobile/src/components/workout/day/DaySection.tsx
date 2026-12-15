import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { Task } from '@indy-kitty/shared';
import { Link2 } from 'lucide-react-native';
import { DayExerciseRow } from './DayExerciseRow';
import { groupBySuperset } from './supersetGrouping';

interface DaySectionProps {
  title: string;
  exercises: Task[]; // already in display order
  showTempo?: boolean;
  showRest?: boolean;
  showRPE?: boolean;
  /** Absent when the programme can't be changed. */
  onSwap?: (exercise: Task) => void;
  onViewHistory: (exercise: Task) => void;
}

/** A titled workout-day section: count badge and exercise cards (supersets grouped in pink). Renders nothing when empty; adding happens in the builder. */
export const DaySection: React.FC<DaySectionProps> = ({
  title,
  exercises,
  showTempo,
  showRest,
  showRPE,
  onSwap,
  onViewHistory,
}) => {
  const theme = useTheme();
  if (exercises.length === 0) return null;
  const groups = groupBySuperset(exercises);

  const renderCard = (exercise: Task) => (
    <DayExerciseRow
      key={exercise._id}
      exercise={exercise}
      showTempo={showTempo}
      showRest={showRest}
      showRPE={showRPE}
      onSwap={onSwap}
      onViewHistory={onViewHistory}
    />
  );

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          paddingBottom: theme.spacing.sm,
          borderBottomWidth: theme.shape.borderWidthStrong,
          borderBottomColor: theme.roles.borderStrong,
          marginBottom: theme.spacing.md,
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.lg,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          {title}
        </Text>
        <View
          style={{
            minWidth: 24,
            height: 24,
            paddingHorizontal: theme.spacing.sm,
            backgroundColor: theme.roles.accent,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.xs,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.textOnAccent,
            }}
          >
            {exercises.length}
          </Text>
        </View>
      </View>

      <View style={{ gap: theme.spacing.md }}>
        {groups.map((group) =>
          group.isSuperset ? (
            <View
              key={group.key}
              style={{
                backgroundColor: theme.colors.accent.highlightSoft,
                borderLeftWidth: 3,
                borderLeftColor: theme.colors.accent.highlight,
                borderRadius: theme.borderRadius.lg,
                padding: theme.spacing.sm,
                // small vertical margin between the superset's exercises
                gap: theme.spacing.sm,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, paddingHorizontal: theme.spacing.xs }}>
                <Link2 size={12} color={theme.colors.accent.highlight} />
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.xs,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.colors.accent.highlight,
                    textTransform: 'uppercase',
                    letterSpacing: 0.8,
                  }}
                >
                  Superset
                </Text>
              </View>
              {group.exercises.map(renderCard)}
            </View>
          ) : (
            <View key={group.key}>{renderCard(group.exercises[0])}</View>
          )
        )}
      </View>
    </View>
  );
};
