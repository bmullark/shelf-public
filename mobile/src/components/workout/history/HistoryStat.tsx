import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme, type Theme } from '@indy-kitty/theme';

interface HistoryStatProps {
  label: string;
  value: string;
}

/** A small label-over-value figure on a workout history card. */
export const HistoryStat: React.FC<HistoryStatProps> = ({ label, value }) => {
  const theme = useTheme();
  const styles = useMemo(() => makeStyles(theme), [theme]);
  return (
    <View style={styles.stat}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
};

const makeStyles = (theme: Theme) => StyleSheet.create({
  stat: {
    gap: 2,
  },
  label: {
    fontSize: theme.typography.fontSize.xs,
    fontFamily: theme.typography.fontFamily.medium,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: theme.roles.textSubtle,
  },
  value: {
    fontSize: theme.typography.fontSize.lg,
    fontFamily: theme.typography.fontFamily.semibold,
    fontVariant: ['tabular-nums'],
    color: theme.roles.text,
  },
});
