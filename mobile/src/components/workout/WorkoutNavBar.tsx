import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronRight } from 'lucide-react-native';

interface WorkoutNavBarProps {
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextLabel: string;
  showNextChevron?: boolean;
  nextDisabled?: boolean;
  nextLoading?: boolean;
  onSkip?: () => void;
}

export const WorkoutNavBar: React.FC<WorkoutNavBarProps> = ({
  onPrev,
  onNext,
  prevDisabled,
  nextLabel,
  showNextChevron,
  nextDisabled,
  nextLoading,
  onSkip,
}) => {
  const theme = useTheme();

  return (
    <View
      style={{
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: theme.roles.bg,
        borderTopWidth: theme.shape.borderWidth,
        borderTopColor: theme.roles.borderStrong,
        paddingHorizontal: theme.spacing.lg,
        paddingTop: theme.spacing.sm,
        paddingBottom: theme.spacing.lg,
        gap: theme.spacing.xs,
      }}
    >
      {onSkip && (
        <Pressable onPress={onSkip} style={{ alignItems: 'center', paddingVertical: theme.spacing.xs }} hitSlop={8}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            Skip this exercise
          </Text>
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <Pressable
          onPress={onPrev}
          disabled={prevDisabled}
          style={{
            flex: 1,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
            opacity: prevDisabled ? 0.3 : 1,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>
            ← Previous
          </Text>
        </Pressable>
        <Pressable
          onPress={onNext}
          disabled={nextDisabled || nextLoading}
          style={{
            flex: 1,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
            flexDirection: 'row',
            justifyContent: 'center',
            gap: theme.spacing.sm,
            opacity: nextDisabled || nextLoading ? 0.6 : 1,
          }}
        >
          {nextLoading ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                {nextLabel}
              </Text>
              {showNextChevron && <ChevronRight size={20} color={theme.roles.textOnAccent} />}
            </>
          )}
        </Pressable>
      </View>
    </View>
  );
};
