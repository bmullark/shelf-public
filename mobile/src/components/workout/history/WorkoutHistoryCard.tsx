import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme, type Theme } from '@indy-kitty/theme';
import { Badge, type BadgeVariant } from '@indy-kitty/ui-primitives';
import type { WorkoutSession } from '@indy-kitty/shared';
import { HistoryStat } from './HistoryStat';

type StatusStyle = { label: string; variant: BadgeVariant; tone: 'solid' | 'soft' };

const STATUS: Record<WorkoutSession['status'], StatusStyle> = {
  completed: { label: 'Completed', variant: 'primary', tone: 'soft' },
  abandoned: { label: 'Abandoned', variant: 'default', tone: 'soft' },
  in_progress: { label: 'In progress', variant: 'primary', tone: 'solid' },
};

const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const formatDuration = (minutes?: number) => {
  if (!minutes) return '--';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
};

const titleOf = (ref: unknown): string | null =>
  ref && typeof ref === 'object' && 'title' in ref ? String((ref as { title: string }).title) : null;

interface WorkoutHistoryCardProps {
  session: WorkoutSession;
  onPress: () => void;
}

/** One past or open session in Workout history. */
export const WorkoutHistoryCard: React.FC<WorkoutHistoryCardProps> = ({ session, onPress }) => {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const status: StatusStyle = STATUS[session.status] ?? { label: session.status, variant: 'default', tone: 'soft' };
  const open = session.status === 'in_progress';
  const completion =
    session.totalExercises > 0 ? Math.round((session.completedExercises / session.totalExercises) * 100) : 0;
  const title = titleOf(session.workoutDay);
  const prs = session.personalRecords?.length ?? 0;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, open && styles.cardOpen, pressed && styles.cardPressed]}
    >
      <View style={styles.header}>
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>{title ?? formatDate(session.startTime)}</Text>
          {title && <Text style={styles.date}>{formatDate(session.startTime)}</Text>}
        </View>
        <Badge label={status.label} variant={status.variant} tone={status.tone} size="small" />
      </View>

      <View style={styles.stats}>
        <HistoryStat label="Duration" value={formatDuration(session.duration)} />
        <HistoryStat label="Exercises" value={`${session.completedExercises} / ${session.totalExercises}`} />
        {session.overallRPE ? <HistoryStat label="RPE" value={String(session.overallRPE)} /> : null}
      </View>

      {session.status === 'completed' && (
        <View style={styles.track} accessibilityLabel={`${completion}% of exercises done`}>
          <View style={[styles.fill, { width: `${completion}%` }]} />
        </View>
      )}

      {open && <Text style={styles.hint}>Tap to resume where you left off.</Text>}

      {prs > 0 && <Badge label={`🏆 ${prs} PR${prs > 1 ? 's' : ''}`} variant="primary" tone="soft" size="small" />}

      {session.notes ? (
        <View style={styles.notes}>
          <Text style={styles.notesText}>{session.notes}</Text>
        </View>
      ) : null}
    </Pressable>
  );
};

const makeStyles = (theme: Theme) => StyleSheet.create({
  card: {
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    backgroundColor: theme.roles.surface,
    borderRadius: theme.shape.radiusCard,
    borderWidth: theme.shape.borderWidth,
    borderColor: theme.roles.border,
  },
  cardOpen: {
    backgroundColor: theme.roles.accentSoft,
    borderColor: theme.roles.accent,
  },
  cardPressed: {
    backgroundColor: theme.roles.surfaceHover,
    borderColor: theme.roles.borderStrong,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: theme.typography.fontSize.base,
    fontFamily: theme.typography.fontFamily.semibold,
    color: theme.roles.text,
  },
  date: {
    fontSize: theme.typography.fontSize.sm,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.roles.textSubtle,
  },
  stats: {
    flexDirection: 'row',
    gap: theme.spacing.xl,
  },
  track: {
    height: theme.spacing.xs,
    backgroundColor: theme.roles.surfaceSunken,
    borderRadius: theme.shape.radiusChip,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: theme.roles.accent,
    borderRadius: theme.shape.radiusChip,
  },
  hint: {
    fontSize: theme.typography.fontSize.sm,
    fontFamily: theme.typography.fontFamily.regular,
    color: theme.roles.accentText,
  },
  notes: {
    paddingTop: theme.spacing.md,
    borderTopWidth: theme.shape.borderWidth,
    borderTopColor: theme.roles.border,
  },
  notesText: {
    fontSize: theme.typography.fontSize.md,
    fontFamily: theme.typography.fontFamily.regular,
    lineHeight: theme.typography.fontSize.md * theme.typography.lineHeight.normal,
    color: theme.roles.textMuted,
  },
});
