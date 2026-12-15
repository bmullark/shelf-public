import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { GuestSummary } from '@indy-kitty/shared';

/** Yes / No / Unanswered / Total tiles with a bar showing the split. */
export const GuestCounters: React.FC<{ summary: GuestSummary }> = ({ summary }) => {
  const theme = useTheme();
  const tiles = [
    { label: 'Yes', value: summary.yes, accent: theme.roles.accent },
    { label: 'No', value: summary.no, accent: theme.roles.danger },
    { label: 'Unanswered', value: summary.pending, accent: theme.roles.borderStrong },
    { label: 'Total', value: summary.total, accent: theme.colors.transparent },
  ];
  const share = (n: number) => (summary.total === 0 ? 0 : (n / summary.total) * 100);
  const extras = [
    summary.dayAfter > 0 && `${summary.dayAfter} coming the day after`,
    summary.dietary > 0 && `${summary.dietary} with dietary needs`,
  ].filter(Boolean);

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.xs }}>
        {tiles.map((t) => (
          <View
            key={t.label}
            accessible
            accessibilityLabel={`${t.label}: ${t.value}`}
            style={{
              flex: 1,
              paddingVertical: theme.spacing.sm,
              paddingHorizontal: theme.spacing.sm,
              borderRadius: theme.borderRadius.md,
              backgroundColor: theme.roles.surfaceHover,
              borderLeftWidth: 3,
              borderLeftColor: t.accent,
            }}
          >
            <Text numberOfLines={1} style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle }}>
              {t.label}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
              {t.value}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: theme.roles.surfaceRaised }}>
        <View style={{ width: `${share(summary.yes)}%`, backgroundColor: theme.roles.accent }} />
        <View style={{ width: `${share(summary.no)}%`, backgroundColor: theme.roles.danger }} />
      </View>
      {extras.length > 0 && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{extras.join(' · ')}</Text>
      )}
    </View>
  );
};
