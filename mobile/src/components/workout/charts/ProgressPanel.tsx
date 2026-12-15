import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '@indy-kitty/theme';
import { linePath, plotPoints } from './chartGeometry';

interface ProgressPanelProps {
  label: string;
  values: (number | null)[];
  width: number;
  height: number;
  color: string;
  /** Highlighted session (shared across stacked panels). */
  selected: number;
  format: (v: number) => string;
}

/** One small line panel: label + selected value on top, line with dots, crosshair at `selected`. */
export const ProgressPanel: React.FC<ProgressPanelProps> = ({ label, values, width, height, color, selected, format }) => {
  const theme = useTheme();
  const points = plotPoints(values, width, height);
  const sel = points.find((p) => p.index === selected);
  const value = values[selected];

  return (
    <View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
        <Text style={{ fontSize: theme.typography.fontSize.xs, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textMuted, textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {label}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {value == null ? '–' : format(value)}
        </Text>
      </View>
      <Svg width={width} height={height}>
        <Line x1={0} x2={width} y1={height - 0.5} y2={height - 0.5} stroke={theme.roles.border} strokeWidth={1} />
        {sel && <Line x1={sel.x} x2={sel.x} y1={0} y2={height} stroke={theme.roles.borderStrong} strokeWidth={1} />}
        <Path d={linePath(points)} stroke={color} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p) => (
          <Circle
            key={p.index}
            cx={p.x}
            cy={p.y}
            r={p.index === selected ? 5 : 3}
            fill={color}
            stroke={theme.roles.bg}
            strokeWidth={p.index === selected ? 2 : 1}
          />
        ))}
      </Svg>
    </View>
  );
};
