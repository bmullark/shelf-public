import React, { useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Wallet } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Button, EmptyState, SectionHeader, showDialog } from '@indy-kitty/ui-primitives';
import {
  canVoid,
  isGroupAdmin,
  ledgerFeed,
  membersOf,
  useGetGroupBalancesQuery,
  useGetGroupExpensesQuery,
  useGetGroupSettlementsQuery,
  useVoidExpenseMutation,
  type Expense,
  type Group,
} from '@indy-kitty/shared';
import { AddExpenseSheet } from '../expense-form/AddExpenseSheet';
import { BalanceSummaryCard, type SettlePrefill } from './BalanceSummaryCard';
import { ExpenseListItem } from './ExpenseListItem';
import { SettleUpSheet } from './SettleUpSheet';

interface Props {
  group: Group;
  me: string;
}

/** The group's kitty: balances, settle-up and every expense and payment (docs/features/invitations.md Track B). */
export const KittySection: React.FC<Props> = ({ group, me }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { data: balances, isLoading } = useGetGroupBalancesQuery(group._id);
  const { data: expenses } = useGetGroupExpensesQuery(group._id);
  const { data: settlements } = useGetGroupSettlementsQuery(group._id);
  const [voidExpense] = useVoidExpenseMutation();
  const [adding, setAdding] = useState(false);
  const [settle, setSettle] = useState<SettlePrefill | null>(null);

  const feed = useMemo(() => ledgerFeed(expenses?.expenses ?? [], settlements?.settlements ?? []), [expenses, settlements]);
  const admin = isGroupAdmin(group, me);
  const someoneElse = membersOf(group).find((p) => p._id !== me)?._id ?? me;

  const confirmVoid = (e: Expense) =>
    showDialog(`Remove “${e.description}”?`, 'Balances are recalculated without it. The record is kept in the group’s history.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => voidExpense({ groupId: group._id, expenseId: e._id }) },
    ]);

  return (
    <View style={{ gap: theme.spacing.md }}>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Button onPress={() => setAdding(true)} style={{ flex: 1 }}>
          Add expense
        </Button>
        <Button variant="secondary" onPress={() => setSettle({ from: me, to: someoneElse, amount: 0 })} style={{ flex: 1 }}>
          Record payment
        </Button>
      </View>

      {isLoading || !balances ? (
        <ActivityIndicator color={theme.roles.accentText} />
      ) : balances.totalSpent === 0 && feed.length === 0 ? (
        <EmptyState
          icon={<Wallet size={48} color={theme.roles.accentText} />}
          title="No shared costs yet"
          message="Add one and everyone’s share is worked out for you."
        />
      ) : (
        <>
          <BalanceSummaryCard balances={balances} me={me} onSettle={setSettle} />
          <View>
            <SectionHeader title="Expenses & payments" />
            {feed.map((item) => (
              <ExpenseListItem
                key={item.kind === 'expense' ? item.expense._id : item.settlement._id}
                item={item}
                me={me}
                onVoid={item.kind === 'expense' && canVoid(item.expense, me, admin) ? confirmVoid : undefined}
              />
            ))}
          </View>
        </>
      )}

      <AddExpenseSheet group={group} me={me} visible={adding} onClose={() => setAdding(false)} bottomInset={insets.bottom} />
      <SettleUpSheet group={group} me={me} prefill={settle} onClose={() => setSettle(null)} bottomInset={insets.bottom} />
    </View>
  );
};
