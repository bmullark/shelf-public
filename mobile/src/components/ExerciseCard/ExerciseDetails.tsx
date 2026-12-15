import { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useTheme, type Theme } from '@indy-kitty/theme';
import type { Task, WorkoutMetadata } from '@indy-kitty/shared';
import { VideoPlayer } from '../VideoPlayer';

interface ExerciseDetailsProps {
  exercise: Task;
  workout: WorkoutMetadata;
  showTempo?: boolean;
}

/** The expanded detail body for an exercise: tempo breakdown, instructions, description, video. */
export const ExerciseDetails = ({ exercise, workout, showTempo = true }: ExerciseDetailsProps) => {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  const [showVideo, setShowVideo] = useState(false);
  const breakdown = workout.tempoBreakdown;

  // Some importers (e.g. Phase-1 Capacity) write the same text into both
  // `metadata.workout.notes` and the task `description`. Only show the description
  // when it actually adds something beyond the instructions.
  const notesText = workout.notes?.length ? workout.notes.join('\n').trim() : '';
  const descriptionText = exercise.description?.trim() ?? '';
  const showDescription = descriptionText.length > 0 && descriptionText !== notesText;

  return (
    <View style={styles.details}>
      {showTempo && breakdown && (
        <View>
          <Text style={styles.detailTitle}>Tempo Breakdown</Text>
          <View style={styles.tempoBreakdown}>
            <View style={styles.tempoPhase}>
              <Text style={styles.tempoLabel}>Down:</Text>
              <Text style={styles.tempoValue}>{breakdown.eccentric}s</Text>
            </View>
            <View style={styles.tempoPhase}>
              <Text style={styles.tempoLabel}>Pause (bottom):</Text>
              <Text style={styles.tempoValue}>{breakdown.bottomPause}s</Text>
            </View>
            <View style={styles.tempoPhase}>
              <Text style={styles.tempoLabel}>Up:</Text>
              <Text style={styles.tempoValue}>{breakdown.concentric}s</Text>
            </View>
            <View style={styles.tempoPhase}>
              <Text style={styles.tempoLabel}>Pause (top):</Text>
              <Text style={styles.tempoValue}>{breakdown.topPause}s</Text>
            </View>
          </View>
        </View>
      )}

      {workout.notes && workout.notes.length > 0 && (
        <View>
          <Text style={styles.detailTitle}>Instructions</Text>
          <View style={styles.notesList}>
            {workout.notes.map((note: string, index: number) => (
              <View key={index} style={styles.note}>
                <Text style={styles.noteBullet}>•</Text>
                <Text style={styles.noteText}>{note}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {showDescription && (
        <View>
          <Text style={styles.detailTitle}>Description</Text>
          <Text style={styles.description}>{descriptionText}</Text>
        </View>
      )}

      {workout.videoUrl && (
        <>
          <TouchableOpacity
            onPress={() => setShowVideo((v) => !v)}
            style={styles.videoButton}
            activeOpacity={0.7}
          >
            <Text style={styles.videoButtonText}>{showVideo ? '▾  Hide Video' : '▶  Watch Video'}</Text>
          </TouchableOpacity>
          {showVideo && (
            <View style={styles.videoPlayer}>
              <VideoPlayer url={workout.videoUrl} />
            </View>
          )}
        </>
      )}
    </View>
  );
};

const makeStyles = (theme: Theme) =>
  StyleSheet.create({
    details: {
      gap: 16,
    },
    detailTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.roles.textMuted,
      marginBottom: 8,
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    tempoBreakdown: {
      gap: 8,
    },
    tempoPhase: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 8,
      backgroundColor: theme.roles.surface,
      borderRadius: 4,
    },
    tempoLabel: {
      fontSize: 14,
      color: theme.roles.textMuted,
    },
    tempoValue: {
      fontSize: 14,
      fontWeight: '700',
      color: theme.roles.text,
    },
    notesList: {
      gap: 8,
    },
    note: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      paddingVertical: 8,
      borderBottomWidth: theme.shape.borderWidth,
      borderBottomColor: theme.roles.border,
    },
    noteBullet: {
      color: theme.roles.accentText,
      fontWeight: '700',
      fontSize: 16,
    },
    noteText: {
      flex: 1,
      fontSize: 14,
      color: theme.roles.textMuted,
      lineHeight: 20,
    },
    description: {
      fontSize: 14,
      color: theme.roles.textMuted,
      lineHeight: 22,
    },
    videoButton: {
      paddingVertical: 10,
      paddingHorizontal: 16,
      backgroundColor: theme.roles.accent,
      borderRadius: 8,
      alignItems: 'center',
    },
    videoButtonText: {
      color: theme.roles.textOnAccent,
      fontSize: 14,
      fontWeight: '600',
    },
    videoPlayer: {
      marginTop: 4,
    },
  });
