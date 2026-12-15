import { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { formatMoney, useGetGroupExpensesQuery, useGetGroupSettlementsQuery, useVoidExpenseMutation, type Expense, canVoid, ledgerFeed, myEffect } from '@indy-kitty/shared';
import { Card, confirmDialog, IconButton, uiStyles } from '../../components/ui';
import { ExpenseEffect } from './Money';
import styles from './GroupDetail.module.css';

const who = (p: { _id: string; name: string }, me: string) => (p._id === me ? 'You' : p.name);
const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

interface LedgerCardProps {
  groupId: string;
  me: string;
  admin: boolean;
}

/** Every expense and payment, newest first. */
export const LedgerCard = ({ groupId, me, admin }: LedgerCardProps) => {
  const { data: expenses } = useGetGroupExpensesQuery(groupId);
  const { data: settlements } = useGetGroupSettlementsQuery(groupId);
  const [voidExpense] = useVoidExpenseMutation();
  const feed = useMemo(() => ledgerFeed(expenses?.expenses ?? [], settlements?.settlements ?? []), [expenses, settlements]);

  const remove = async (e: Expense) => {
    const ok = await confirmDialog({
      title: `Remove “${e.description}”?`,
      message: 'Balances are recalculated without it. The record is kept in the group’s history.',
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (ok) await voidExpense({ groupId, expenseId: e._id });
  };

  return (
    <Card title="Expenses & payments">
      {feed.length === 0 ? (
        <p className={uiStyles.muted}>Nothing yet.</p>
      ) : (
        <ul className={styles.rows}>
          {feed.map((item) =>
            item.kind === 'expense' ? (
              <li key={item.expense._id} className={styles.row}>
                <span className={styles.who}>
                  <span className={styles.name}>{item.expense.description}</span>
                  <span className={styles.meta}>
                    {day(item.at)} · {who(item.expense.paidBy, me)} paid{' '}
                    {formatMoney(item.expense.amount, item.expense.currency)} · split {item.expense.participants.length} ways
                  </span>
                </span>
                <span className={styles.end}>
                  <ExpenseEffect effect={myEffect(item.expense, me)} currency={item.expense.currency} />
                  {canVoid(item.expense, me, admin) && (
                    <IconButton label={`Remove ${item.expense.description}`} size="sm" onClick={() => remove(item.expense)}>
                      <Trash2 size={14} />
                    </IconButton>
                  )}
                </span>
              </li>
            ) : (
              <li key={item.settlement._id} className={styles.row}>
                <span className={styles.who}>
                  <span className={styles.name}>
                    {who(item.settlement.from, me)} paid {who(item.settlement.to, me)}
                  </span>
                  <span className={styles.meta}>
                    {day(item.at)}
                    {item.settlement.method ? ` · ${item.settlement.method}` : ''}
                  </span>
                </span>
                <span className={styles.square}>{formatMoney(item.settlement.amount, item.settlement.currency)}</span>
              </li>
            )
          )}
        </ul>
      )}
    </Card>
  );
};
