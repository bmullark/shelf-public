import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Badge } from '@indy-kitty/ui-primitives';
import { ChevronRight, Dumbbell } from 'lucide-react-native';

interface TrainingHeaderProps {
  /** Small caps label above the title, e.g. "Your training". */
  eyebrow: string;
  title: string;
  coachName?: string | null;
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Dumbbell + eyebrow + title (+ coach badge) row shared by every training card. */
export const TrainingHeader: React.FC<TrainingHeaderProps> = ({ eyebrow, title, coachName, onPress, accessibilityLabel }) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
    >
      <Dumbbell size={20} color={theme.roles.accentText} />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.xs,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.textSubtle,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          {eyebrow}
        </Text>
        <Text
          numberOfLines={1}
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          {title}
        </Text>
      </View>
      {coachName && <Badge label={`From ${coachName}`} variant="primary" size="small" />}
      {onPress && <ChevronRight size={20} color={theme.roles.textMuted} />}
    </Pressable>
  );
};
