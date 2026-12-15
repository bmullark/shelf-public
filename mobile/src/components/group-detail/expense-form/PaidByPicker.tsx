import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip } from '@indy-kitty/ui-primitives';
import { useExpenseForm } from './ExpenseFormContext';

/** Who paid, as chips (no nested picker sheet inside the add-expense sheet). */
export const PaidByPicker: React.FC = () => {
  const theme = useTheme();
  const { draft, dispatch, people, me } = useExpenseForm();
  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Paid by</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>
        {people.map((p) => (
          <Chip
            key={p._id}
            label={p._id === me ? 'You' : p.name}
            selected={draft.paidBy === p._id}
            onPress={() => dispatch({ type: 'set', field: 'paidBy', value: p._id })}
          />
        ))}
      </View>
    </View>
  );
};
