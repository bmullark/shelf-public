import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar } from '@indy-kitty/ui-primitives';
import { circleProgressRatio, type CirclePerson, type CircleProgress } from '@indy-kitty/shared';

const RING = 3;
const AVATAR = 48;

/** A person's avatar inside a ring that fills as their shared day gets done. */
export const CircleAvatar: React.FC<{ person: CirclePerson; progress: CircleProgress }> = ({ person, progress }) => {
  const theme = useTheme();
  const size = AVATAR + RING * 4;
  const radius = (size - RING) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = circleProgressRatio(progress);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={theme.roles.border} strokeWidth={RING} fill="none" />
        {ratio > 0 && (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={ratio === 1 ? theme.roles.success : theme.roles.accent}
            strokeWidth={RING}
            fill="none"
            strokeDasharray={`${circumference * ratio} ${circumference}`}
            strokeLinecap="round"
          />
        )}
      </Svg>
      <UserAvatar user={person} size="large" />
    </View>
  );
};
