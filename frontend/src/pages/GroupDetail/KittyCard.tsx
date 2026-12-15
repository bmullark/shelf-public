import { formatMoney, useGetGroupBalancesQuery, type LedgerPerson } from '@indy-kitty/shared';
import { Button, Card, LoadingState, uiStyles } from '../../components/ui';
import { Balance } from './Money';
import styles from './GroupDetail.module.css';

interface KittyCardProps {
  groupId: string;
  me: string;
  onAddExpense: () => void;
  onSettle: (prefill: { from: string; to: string; amount: number }) => void;
}

const nameOf = (p: LedgerPerson, me: string) => (p._id === me ? 'You' : p.name);

/** Who's owed, who owes, and the fewest payments that would square everyone up. */
export const KittyCard = ({ groupId, me, onAddExpense, onSettle }: KittyCardProps) => {
  const { data, isLoading } = useGetGroupBalancesQuery(groupId);
  const action = (
    <Button size="sm" onClick={onAddExpense}>
      Add expense
    </Button>
  );
  if (isLoading || !data) {
    return (
      <Card title="Kitty" action={action}>
        <LoadingState />
      </Card>
    );
  }
  const { currency, totalSpent, balances, transfers } = data;

  return (
    <Card title={`Kitty · ${formatMoney(totalSpent, currency)} spent`} action={action}>
      {totalSpent === 0 ? (
        <p className={uiStyles.muted}>No shared costs yet. Add one and everyone’s share is worked out for you.</p>
      ) : (
        <>
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Balances</h3>
            <ul className={styles.rows}>
              {balances.map(({ user, net }) => (
                <li key={user._id} className={styles.row}>
                  <span className={styles.name}>{nameOf(user, me)}</span>
                  <Balance net={net} currency={currency} />
                </li>
              ))}
            </ul>
          </div>
          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>To settle up</h3>
            {transfers.length === 0 ? (
              <p className={uiStyles.muted}>Everyone’s square.</p>
            ) : (
              <ul className={styles.rows}>
                {transfers.map((t) => (
                  <li key={`${t.from._id}-${t.to._id}`} className={styles.row}>
                    <span>
                      <strong>{nameOf(t.from, me)}</strong> → <strong>{nameOf(t.to, me)}</strong> · {formatMoney(t.amount, currency)}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => onSettle({ from: t.from._id, to: t.to._id, amount: t.amount })}>
                      Record payment
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </Card>
  );
};
