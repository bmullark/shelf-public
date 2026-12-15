import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Play, Pencil } from 'lucide-react-native';

interface WorkoutDayHeaderProps {
  title: string;
  exerciseCount: number;
  onBack: () => void;
  /** Absent when this user may not change the programme. */
  onEdit?: () => void;
}

/** Session overview header: back, title, Edit, and the exercise count chip. */
export const WorkoutDayHeader: React.FC<WorkoutDayHeaderProps> = ({ title, exerciseCount, onBack, onEdit }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.lg,
        paddingTop: insets.top + theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.colors.neutral[200],
      }}
    >
      <Pressable onPress={onBack} style={{ marginBottom: theme.spacing.md }}>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>← Back</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md }}>
        <Text
          style={{
            flex: 1,
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          {title}
        </Text>
        {onEdit && (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Edit session"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.sm,
            borderWidth: theme.shape.borderWidth,
            borderColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
          }}
        >
          <Pencil size={14} color={theme.roles.accentText} />
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>Edit</Text>
        </Pressable>
        )}
      </View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
        <View
          style={{
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.sm,
            backgroundColor: theme.roles.surface,
            borderRadius: theme.borderRadius.sm,
          }}
        >
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
            {exerciseCount} {exerciseCount === 1 ? 'Exercise' : 'Exercises'}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface StartWorkoutBarProps {
  onPress: () => void;
  isStarting: boolean;
  isResuming?: boolean;
}

/** Pinned footer with the Start Workout button. */
export const StartWorkoutBar: React.FC<StartWorkoutBarProps> = ({ onPress, isStarting, isResuming }) => {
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
        padding: theme.spacing.lg,
        ...theme.shadows.lg,
      }}
    >
      <Pressable
        onPress={onPress}
        disabled={isStarting}
        accessibilityRole="button"
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: theme.spacing.sm,
          paddingVertical: theme.spacing.md,
          paddingHorizontal: theme.spacing.xl,
          backgroundColor: theme.roles.accent,
          borderRadius: theme.borderRadius.md,
          opacity: isStarting ? 0.6 : 1,
          ...theme.shadows.md,
        }}
      >
        {isStarting ? (
          <ActivityIndicator color={theme.roles.textOnAccent} />
        ) : (
          <>
            <Play size={20} color={theme.roles.textOnAccent} fill={theme.roles.textOnAccent} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textOnAccent,
              }}
            >
              {isResuming ? 'Resume Workout' : 'Start Workout'}
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
};
