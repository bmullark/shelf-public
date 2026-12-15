import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { LedgerTone } from '@indy-kitty/shared';

/** Ledger wording in its tone: green when owed, red when owing, muted when square. */
export const LedgerAmount: React.FC<{ text: string; tone: LedgerTone }> = ({ text, tone }) => {
  const theme = useTheme();
  const color = tone === 'owed' ? theme.roles.success : tone === 'owes' ? theme.roles.danger : theme.roles.textMuted;
  return <Text style={{ color, fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold }}>{text}</Text>;
};
