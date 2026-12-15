import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Info, History, Video, Repeat } from 'lucide-react-native';

interface ExerciseHeaderProps {
  title: string;
  hasVideo?: boolean;
  showVideo?: boolean;
  onToggleVideo?: () => void;
  onHistory: () => void;
  onInfo?: () => void;
  onSwap?: () => void;
  isSwapped?: boolean;
}

/**
 * Exercise title with the standard video / history / info actions.
 * Shared by the standalone and superset flows.
 */
export const ExerciseHeader: React.FC<ExerciseHeaderProps> = ({
  title,
  hasVideo,
  showVideo,
  onToggleVideo,
  onHistory,
  onInfo,
  onSwap,
  isSwapped,
}) => {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: theme.spacing.md,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.xl,
          fontFamily: theme.typography.fontFamily.bold,
          color: theme.roles.text,
          flex: 1,
        }}
      >
        {title}
      </Text>
      <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
        {hasVideo && onToggleVideo && (
          <Pressable onPress={onToggleVideo} style={{ padding: theme.spacing.sm }}>
            <Video size={22} color={showVideo ? theme.roles.accent : theme.roles.textMuted} />
          </Pressable>
        )}
        {onSwap && (
          <Pressable onPress={onSwap} style={{ padding: theme.spacing.sm }}>
            <Repeat size={22} color={isSwapped ? theme.roles.accent : theme.roles.textMuted} />
          </Pressable>
        )}
        <Pressable onPress={onHistory} style={{ padding: theme.spacing.sm }}>
          <History size={22} color={theme.roles.textMuted} />
        </Pressable>
        {onInfo && (
          <Pressable onPress={onInfo} style={{ padding: theme.spacing.sm }}>
            <Info size={24} color={theme.roles.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
};
