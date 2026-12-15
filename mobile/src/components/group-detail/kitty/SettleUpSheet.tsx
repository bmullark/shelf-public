import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Chip, Input } from '@indy-kitty/ui-primitives';
import { formatMoney, ledgerName, membersOf, parseMoney, toAmountText, useCreateSettlementMutation, type Group } from '@indy-kitty/shared';
import type { SettlePrefill } from './BalanceSummaryCard';

interface Props {
  group: Group;
  me: string;
  /** Null hides the sheet. */
  prefill: SettlePrefill | null;
  onClose: () => void;
  bottomInset?: number;
}

const PersonChips: React.FC<{ label: string; group: Group; me: string; value: string; onChange: (id: string) => void }> = ({ label, group, me, value, onChange }) => {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {membersOf(group).map((p) => (
          <Chip key={p._id} label={ledgerName(p, me)} selected={value === p._id} onPress={() => onChange(p._id)} />
        ))}
      </View>
    </View>
  );
};

const SettleUpForm: React.FC<{ group: Group; me: string; prefill: SettlePrefill; onDone: () => void }> = ({ group, me, prefill, onDone }) => {
  const theme = useTheme();
  const currency = group.defaultCurrency ?? 'EUR';
  const [from, setFrom] = useState(prefill.from);
  const [to, setTo] = useState(prefill.to);
  const [amountText, setAmountText] = useState(prefill.amount ? toAmountText(prefill.amount, currency) : '');
  const [method, setMethod] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [createSettlement, { isLoading }] = useCreateSettlementMutation();
  const amount = parseMoney(amountText, currency);

  const save = async () => {
    if (!amount) return setError('Enter an amount');
    if (from === to) return setError('Pick two different people');
    try {
      await createSettlement({ groupId: group._id, from, to, amount, method: method.trim() || undefined }).unwrap();
      onDone();
    } catch (e) {
      setError((e as { data?: { error?: string } }).data?.error ?? 'Could not record the payment');
    }
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ gap: theme.spacing.md }}>
      <PersonChips label="Who paid" group={group} me={me} value={from} onChange={setFrom} />
      <PersonChips label="Who received it" group={group} me={me} value={to} onChange={setTo} />
      <Input label={`Amount (${currency})`} keyboardType="decimal-pad" value={amountText} onChangeText={setAmountText} placeholder="0.00" />
      <Input label="How (optional)" value={method} onChangeText={setMethod} placeholder="Bank transfer, Tikkie, cash…" />
      {error && <Text style={{ color: theme.roles.danger, fontSize: theme.typography.fontSize.sm }}>{error}</Text>}
      <Button loading={isLoading} onPress={save} fullWidth>
        {`Record ${amount ? formatMoney(amount, currency) : 'payment'}`}
      </Button>
    </ScrollView>
  );
};

/** Record that one member paid another back. The app never moves money itself. */
export const SettleUpSheet: React.FC<Props> = ({ group, me, prefill, onClose, bottomInset }) => (
  <BottomSheet visible={!!prefill} onClose={onClose} title="Record a payment" bottomInset={bottomInset}>
    {prefill && <SettleUpForm group={group} me={me} prefill={prefill} onDone={onClose} />}
  </BottomSheet>
);
