import React from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { BubbleOffset } from './fabBubbleLayout';

export const BUBBLE_SIZE = 52;
export const BUBBLE_LABEL_WIDTH = 96;
const LABEL_WIDTH = BUBBLE_LABEL_WIDTH;

interface FabBubbleProps {
  icon: React.ReactNode;
  title: string;
  offset: BubbleOffset;
  /** FAB centre in window coordinates. */
  origin: { x: number; y: number };
  /** 0 = tucked under the FAB, 1 = out on the circle. */
  progress: Animated.Value;
  /** Staggers each bubble slightly behind the previous one. */
  index: number;
  onPress: () => void;
}

/** One circular option that slides out from under the + along its arc, title beneath. */
export const FabBubble: React.FC<FabBubbleProps> = ({ icon, title, offset, origin, progress, index, onPress }) => {
  const theme = useTheme();
  const start = Math.min(index * 0.08, 0.3);
  const travel = progress.interpolate({ inputRange: [start, 1], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        left: origin.x - LABEL_WIDTH / 2,
        top: origin.y - BUBBLE_SIZE / 2,
        width: LABEL_WIDTH,
        alignItems: 'center',
        opacity: travel,
        transform: [
          { translateX: Animated.multiply(travel, offset.x) },
          { translateY: Animated.multiply(travel, offset.y) },
          { scale: travel.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) },
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={({ pressed }) => ({
          width: BUBBLE_SIZE,
          height: BUBBLE_SIZE,
          borderRadius: BUBBLE_SIZE / 2,
          backgroundColor: theme.colors.gradient.start,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: pressed ? 0.85 : 1,
          ...theme.shadows.md,
        })}
      >
        {icon}
      </Pressable>
      <View
        style={{
          marginTop: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 2,
          borderRadius: theme.borderRadius.full,
          backgroundColor: theme.roles.bg,
          ...theme.shadows.sm,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            fontSize: theme.typography.fontSize.xs,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
            textAlign: 'center',
          }}
        >
          {title}
        </Text>
      </View>
    </Animated.View>
  );
};
