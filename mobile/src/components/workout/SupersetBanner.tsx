import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

interface SupersetBannerProps {
  groupLabel: string;
  round: number;
  rounds: number;
  /** One chip per exercise in the superset (A1 / A2 …). */
  labels: string[];
  activeIndex: number;
}

/** "Superset A · Round 2 of 3" banner with a chip per exercise. */
export const SupersetBanner: React.FC<SupersetBannerProps> = ({ groupLabel, round, rounds, labels, activeIndex }) => {
  const theme = useTheme();
  return (
    <>
      {/* Superset + round banner */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          backgroundColor: theme.roles.accent,
          borderRadius: theme.borderRadius.md,
          marginBottom: theme.spacing.md,
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.sm,
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.textOnAccent,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          Superset {groupLabel}
        </Text>
        <Text
          style={{
            fontSize: theme.typography.fontSize.sm,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.textOnAccent,
          }}
        >
          Round {round + 1} of {rounds}
        </Text>
      </View>

      {/* Exercise chips (A1 / A2 …) */}
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
        {labels.map((label, i) => {
          const active = i === activeIndex;
          return (
            <View
              key={`${i}-${label}`}
              style={{
                paddingVertical: theme.spacing.xs,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.borderRadius.full,
                backgroundColor: active ? theme.roles.accent : theme.roles.bg,
                borderWidth: theme.shape.borderWidth,
                borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: active ? theme.roles.textOnAccent : theme.roles.textMuted,
                }}
              >
                {label}
              </Text>
            </View>
          );
        })}
      </View>
    </>
  );
};
