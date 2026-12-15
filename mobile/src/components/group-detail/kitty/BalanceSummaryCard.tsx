import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Card } from '@indy-kitty/ui-primitives';
import { balanceText, formatMoney, ledgerName, type GroupBalances } from '@indy-kitty/shared';
import { LedgerAmount } from './LedgerAmount';

export interface SettlePrefill {
  from: string;
  to: string;
  amount: number;
}

interface Props {
  balances: GroupBalances;
  me: string;
  onSettle: (prefill: SettlePrefill) => void;
}

const headline = (net: number, currency: string): string => {
  if (net === 0) return 'You’re settled up';
  return net > 0 ? `You’re owed ${formatMoney(net, currency)}` : `You owe ${formatMoney(-net, currency)}`;
};

/** Where you stand, everyone's balance, and the fewest payments that square the group up. */
export const BalanceSummaryCard: React.FC<Props> = ({ balances, me, onSettle }) => {
  const theme = useTheme();
  const { currency, totalSpent, transfers } = balances;
  const myNet = balances.balances.find((b) => b.user._id === me)?.net ?? 0;
  const label = { fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, fontFamily: theme.typography.fontFamily.semibold };
  const row = { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, minHeight: 32 };

  return (
    <Card variant="outlined" style={{ gap: theme.spacing.md }}>
      <View>
        <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          {headline(myNet, currency)}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{formatMoney(totalSpent, currency)} spent together</Text>
      </View>

      <View>
        <Text style={label}>Balances</Text>
        {balances.balances.map(({ user, net }) => (
          <View key={user._id} style={row}>
            <Text style={{ color: theme.roles.text, fontSize: theme.typography.fontSize.base }}>{ledgerName(user, me)}</Text>
            <LedgerAmount {...balanceText(net, currency)} />
          </View>
        ))}
      </View>

      <View>
        <Text style={label}>To settle up</Text>
        {transfers.length === 0 ? (
          <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>Everyone’s square.</Text>
        ) : (
          transfers.map((t) => (
            <View key={`${t.from._id}-${t.to._id}`} style={row}>
              <Text style={{ flex: 1, color: theme.roles.text, fontSize: theme.typography.fontSize.sm }}>
                {ledgerName(t.from, me)} → {ledgerName(t.to, me)} · {formatMoney(t.amount, currency)}
              </Text>
              <Button size="small" variant="ghost" onPress={() => onSettle({ from: t.from._id, to: t.to._id, amount: t.amount })}>
                Record
              </Button>
            </View>
          ))
        )}
      </View>
    </Card>
  );
};
