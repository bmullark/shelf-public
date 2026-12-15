import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { formatWeight } from '@indy-kitty/shared';
import type { User } from '@indy-kitty/shared';

export interface SetHistoryRow {
  setNumber: number;
  /** Kilograms, as stored. */
  weight?: number;
  reps?: number;
  rpe?: number;
}

interface SetHistoryTableProps {
  title: string;
  rows: SetHistoryRow[];
  user: User | null;
  /** The set being logged now; its row is highlighted so the same set can be compared. */
  highlightSet?: number;
}

/** A compact Set / Weight / Reps / RPE table. Renders nothing without rows. */
export const SetHistoryTable: React.FC<SetHistoryTableProps> = ({ title, rows, user, highlightSet }) => {
  const theme = useTheme();
  if (rows.length === 0) return null;

  const cell = (flex: number, bold: boolean) => ({
    flex,
    fontSize: theme.typography.fontSize.xs,
    fontFamily: bold ? theme.typography.fontFamily.semibold : theme.typography.fontFamily.regular,
    color: bold ? theme.roles.text : theme.roles.textMuted,
  });

  return (
    <View
      accessibilityLabel={title}
      style={{ padding: theme.spacing.md, backgroundColor: theme.roles.bg, borderRadius: theme.shape.radiusCard, marginBottom: theme.spacing.md }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textMuted,
          marginBottom: theme.spacing.xs,
        }}
      >
        {title}
      </Text>
      <View style={{ flexDirection: 'row', paddingVertical: 2 }}>
        <Text style={cell(1, false)}>Set</Text>
        <Text style={cell(2, false)}>Weight</Text>
        <Text style={cell(1.5, false)}>Reps</Text>
        <Text style={cell(1, false)}>RPE</Text>
      </View>
      {rows.map((r) => {
        const active = r.setNumber === highlightSet;
        return (
          <View
            key={r.setNumber}
            testID={active ? 'set-history-active' : undefined}
            style={{
              flexDirection: 'row',
              paddingVertical: 2,
              paddingHorizontal: theme.spacing.xs,
              marginHorizontal: -theme.spacing.xs,
              borderRadius: theme.shape.radiusControl,
              backgroundColor: active ? theme.roles.accentSoft : undefined,
            }}
          >
            <Text style={cell(1, active)}>{r.setNumber}</Text>
            <Text style={cell(2, active)}>{r.weight ? formatWeight(r.weight, user) : '–'}</Text>
            <Text style={cell(1.5, active)}>{r.reps ?? '–'}</Text>
            <Text style={cell(1, active)}>{r.rpe ?? '–'}</Text>
          </View>
        );
      })}
    </View>
  );
};
