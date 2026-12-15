import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { effectText, formatMoney, ledgerName, myEffect, type Expense, type LedgerFeedItem } from '@indy-kitty/shared';
import { LedgerAmount } from './LedgerAmount';

interface Props {
  item: LedgerFeedItem;
  me: string;
  /** Present when the viewer may remove this expense. */
  onVoid?: (expense: Expense) => void;
}

const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** One line of the kitty: an expense (with what it meant for you) or a payment back. */
export const ExpenseListItem: React.FC<Props> = ({ item, me, onVoid }) => {
  const theme = useTheme();
  const title = { fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text };
  const meta = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: 2 };
  const rowStyle = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: theme.shape.borderWidth,
    borderBottomColor: theme.roles.border,
  };

  if (item.kind === 'settlement') {
    const s = item.settlement;
    return (
      <View style={rowStyle}>
        <View style={{ flex: 1 }}>
          <Text style={title}>
            {ledgerName(s.from, me)} paid {ledgerName(s.to, me)}
          </Text>
          <Text style={meta}>
            {day(item.at)}
            {s.method ? ` · ${s.method}` : ''}
          </Text>
        </View>
        <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>{formatMoney(s.amount, s.currency)}</Text>
      </View>
    );
  }

  const e = item.expense;
  return (
    <View style={rowStyle}>
      <View style={{ flex: 1 }}>
        <Text style={title}>{e.description}</Text>
        <Text style={meta}>
          {day(item.at)} · {ledgerName(e.paidBy, me)} paid {formatMoney(e.amount, e.currency)} · {e.participants.length} ways
        </Text>
      </View>
      <LedgerAmount {...effectText(myEffect(e, me), e.currency)} />
      {onVoid && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${e.description}`} hitSlop={8} onPress={() => onVoid(e)}>
          <Trash2 size={16} color={theme.roles.textMuted} />
        </Pressable>
      )}
    </View>
  );
};
