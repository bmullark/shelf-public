import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Input } from '@indy-kitty/ui-primitives';
import type { Group } from '@indy-kitty/shared';
import { ExpenseFormProvider, useExpenseForm } from './ExpenseFormContext';
import { PaidByPicker } from './PaidByPicker';
import { SplitTypeSelector } from './SplitTypeSelector';
import { ExpenseShareRows } from './ExpenseShareRows';

const ExpenseFormBody: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const theme = useTheme();
  const { draft, dispatch, currency, error, isSaving, save } = useExpenseForm();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ gap: theme.spacing.md }}>
      <Input
        label="What for"
        placeholder="Energy bill, groceries…"
        value={draft.description}
        onChangeText={(value) => dispatch({ type: 'set', field: 'description', value })}
      />
      <Input
        label={`Amount (${currency})`}
        placeholder="0.00"
        keyboardType="decimal-pad"
        value={draft.amountText}
        onChangeText={(value) => dispatch({ type: 'set', field: 'amountText', value })}
      />
      <PaidByPicker />
      <SplitTypeSelector />
      <ExpenseShareRows />
      {error && <Text style={{ color: theme.roles.danger, fontSize: theme.typography.fontSize.sm }}>{error}</Text>}
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Button variant="ghost" onPress={onDone} style={{ flex: 1 }}>
          Cancel
        </Button>
        <Button loading={isSaving} onPress={async () => (await save()) && onDone()} style={{ flex: 1 }}>
          Add
        </Button>
      </View>
    </ScrollView>
  );
};

interface Props {
  group: Group;
  me: string;
  visible: boolean;
  onClose: () => void;
  bottomInset?: number;
}

/** Add a shared cost to the group's kitty. The form remounts (fresh draft) each time the sheet opens. */
export const AddExpenseSheet: React.FC<Props> = ({ group, me, visible, onClose, bottomInset }) => (
  <BottomSheet visible={visible} onClose={onClose} title="Add expense" bottomInset={bottomInset}>
    {visible && (
      <ExpenseFormProvider group={group} me={me}>
        <ExpenseFormBody onDone={onClose} />
      </ExpenseFormProvider>
    )}
  </BottomSheet>
);
