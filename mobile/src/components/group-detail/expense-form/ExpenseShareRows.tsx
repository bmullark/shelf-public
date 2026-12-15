import React from 'react';
import { Text, TextInput, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Checkbox } from '@indy-kitty/ui-primitives';
import { formatMoney } from '@indy-kitty/shared';
import { useExpenseForm } from './ExpenseFormContext';

/** Who shares the cost: tick people in or out; on an exact split, type each share. */
export const ExpenseShareRows: React.FC = () => {
  const theme = useTheme();
  const { draft, dispatch, people, me, shares, currency } = useExpenseForm();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      {people.map((p) => {
        const included = draft.participants.includes(p._id);
        const share = shares[p._id];
        const name = p._id === me ? 'You' : p.name;
        return (
          <View key={p._id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: theme.shape.controlHeightMd }}>
            <Checkbox label={name} checked={included} onChange={() => dispatch({ type: 'toggle', userId: p._id })} />
            {included && draft.splitType === 'exact' ? (
              <TextInput
                accessibilityLabel={`${name} share`}
                keyboardType="decimal-pad"
                value={draft.shares[p._id] ?? ''}
                placeholder="0.00"
                placeholderTextColor={theme.roles.textSubtle}
                onChangeText={(value) => dispatch({ type: 'share', userId: p._id, value })}
                style={{
                  width: 96,
                  textAlign: 'right',
                  paddingVertical: theme.spacing.xs,
                  paddingHorizontal: theme.spacing.sm,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: theme.roles.borderStrong,
                  borderRadius: theme.shape.radiusControl,
                  color: theme.roles.text,
                  fontSize: theme.typography.fontSize.base,
                }}
              />
            ) : (
              <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
                {included && share ? formatMoney(share, currency) : '—'}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
};
