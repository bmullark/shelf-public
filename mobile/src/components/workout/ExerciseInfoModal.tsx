import React from 'react';
import { View, Text, Pressable, Modal, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { X, Video } from 'lucide-react-native';

interface ExerciseInfoModalProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  sets: number;
  reps: string;
  duration?: number;
  tempo?: string;
  restSeconds: number;
  rpe?: string;
  hasVideo?: boolean;
  onWatchVideo?: () => void;
}

/**
 * Bottom-sheet modal showing an exercise's prescription and notes.
 * Shared by the standalone and superset flows.
 */
export const ExerciseInfoModal: React.FC<ExerciseInfoModalProps> = ({
  visible,
  onClose,
  title,
  description,
  sets,
  reps,
  duration,
  tempo,
  restSeconds,
  rpe,
  hasVideo,
  onWatchVideo,
}) => {
  const theme = useTheme();

  const row = (label: string, value: string) => (
    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
      {label}: {value}
    </Text>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={[styles.overlay, { backgroundColor: theme.roles.scrim }]} onPress={onClose}>
        <View
          style={[styles.content, { backgroundColor: theme.roles.bg }]}
          onStartShouldSetResponder={() => true}
        >
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: theme.spacing.lg,
              borderBottomWidth: theme.shape.borderWidth,
              borderBottomColor: theme.roles.borderStrong,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
              Exercise Info
            </Text>
            <Pressable onPress={onClose}>
              <X size={24} color={theme.roles.textMuted} />
            </Pressable>
          </View>
          <View style={{ padding: theme.spacing.lg }}>
            <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text, marginBottom: theme.spacing.sm }}>
              {title}
            </Text>
            {description ? (
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, lineHeight: 20 }}>
                {description}
              </Text>
            ) : null}
            <View style={{ marginTop: theme.spacing.lg, gap: theme.spacing.sm }}>
              {row('Sets', String(sets))}
              {duration ? row('Duration', `${duration}s`) : row('Reps', reps)}
              {tempo ? row('Tempo', tempo) : null}
              {row('Rest', `${restSeconds}s`)}
              {rpe ? row('RPE', rpe) : null}
            </View>
            {hasVideo && onWatchVideo && (
              <Pressable
                onPress={onWatchVideo}
                style={{
                  marginTop: theme.spacing.lg,
                  paddingVertical: theme.spacing.md,
                  paddingHorizontal: theme.spacing.xl,
                  backgroundColor: theme.roles.accent,
                  borderRadius: theme.borderRadius.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: theme.spacing.sm,
                }}
              >
                <Video size={18} color={theme.roles.textOnAccent} />
                <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textOnAccent }}>
                  Watch Video
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  content: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
});
