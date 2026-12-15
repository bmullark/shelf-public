import React, { useEffect, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { ProgressPoint } from '../../../utils/exerciseProgress';
import { weightTrend } from '../../../utils/exerciseProgress';
import { nearestIndex } from './chartGeometry';
import { ProgressPanel } from './ProgressPanel';

interface ExerciseProgressChartProps {
  points: ProgressPoint[];
  unit: string;
}

const PANEL_HEIGHT = 56;
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * Top set per session as three stacked panels (weight, reps, RPE) sharing one
 * crosshair, like the trainer portal's linked panels. Tap to inspect a session.
 */
export const ExerciseProgressChart: React.FC<ExerciseProgressChartProps> = ({ points, unit }) => {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState(points.length - 1);
  useEffect(() => setSelected(points.length - 1), [points.length]);

  if (points.length === 0) return null;

  const hasWeight = points.some((p) => p.weight > 0);
  const hasRpe = points.some((p) => p.rpe !== null);
  const trend = hasWeight ? weightTrend(points) : null;
  const panels = [
    hasWeight && { label: 'Weight', values: points.map((p) => p.weight), color: theme.roles.accentText, format: (v: number) => `${v} ${unit}` },
    { label: 'Reps', values: points.map((p) => p.reps), color: theme.colors.accent.highlight, format: (v: number) => String(v) },
    hasRpe && { label: 'RPE', values: points.map((p) => p.rpe), color: theme.roles.warning, format: (v: number) => String(v) },
  ].filter(Boolean) as { label: string; values: (number | null)[]; color: string; format: (v: number) => string }[];

  return (
    <View
      style={{ backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, padding: theme.spacing.lg, gap: theme.spacing.md }}
    >
      <View>
        <Text style={{ fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          Progress
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
          Top set per session{trend ? ` · ${trend}` : ''}
        </Text>
      </View>

      <Pressable
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onPress={(e) => setSelected(nearestIndex(points.length, width, e.nativeEvent.locationX))}
        accessibilityRole="adjustable"
        accessibilityLabel={`Progress chart, ${points.length} sessions. Showing ${shortDate(points[selected]?.date ?? points[0].date)}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) =>
          setSelected((s) => Math.min(points.length - 1, Math.max(0, s + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))
        }
        style={{ gap: theme.spacing.md }}
      >
        {width > 0 &&
          panels.map((p) => (
            <ProgressPanel key={p.label} label={p.label} values={p.values} color={p.color} format={p.format} width={width} height={PANEL_HEIGHT} selected={selected} />
          ))}
      </Pressable>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle }}>{shortDate(points[0].date)}</Text>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.text, fontFamily: theme.typography.fontFamily.semibold }}>
          {shortDate(points[selected]?.date ?? points[0].date)}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle }}>{shortDate(points[points.length - 1].date)}</Text>
      </View>
    </View>
  );
};
