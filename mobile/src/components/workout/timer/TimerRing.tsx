import React from 'react';
import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

interface TimerRingProps {
  size: number;
  /** 0 → 1 */
  progress: number;
  color: string;
  trackColor: string;
  strokeWidth?: number;
  children?: React.ReactNode;
}

export const TimerRing: React.FC<TimerRingProps> = ({ size, progress, color, trackColor, strokeWidth = 12, children }) => {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p)}
          strokeLinecap="round"
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
};
