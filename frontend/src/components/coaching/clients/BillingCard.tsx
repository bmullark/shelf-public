import type { TrainerClientBilling } from '@indy-kitty/shared';
import { Card, uiStyles as ui } from '../../ui';
import { formatMoney } from './format';
import styles from './Clients.module.css';

const PLAN_LABEL = { session_pack: 'Session pack', monthly: 'Monthly', per_session: 'Pay per session' } as const;

const hasBillingData = (b: TrainerClientBilling) => Boolean(b.plan || b.rate !== null || b.sessionsRemaining !== null);

/** Placeholder until payments ship — see docs/features/trainer-portal.md#payments-planned. */
export const BillingCard = ({ billing }: { billing: TrainerClientBilling }) => {
  if (!hasBillingData(billing)) {
    return (
      <Card title="Billing">
        <p className={ui.muted}>Coming soon: take payments, sell session packs and send invoices from here.</p>
      </Card>
    );
  }
  return (
    <Card title="Billing">
      <dl className={styles.facts}>
        <div>
          <dt>Plan</dt>
          <dd>{billing.plan ? PLAN_LABEL[billing.plan] : '—'}</dd>
        </div>
        <div>
          <dt>Rate</dt>
          <dd>{formatMoney(billing.rate, billing.currency || 'EUR')}</dd>
        </div>
        <div>
          <dt>Sessions left</dt>
          <dd>{billing.sessionsRemaining ?? '—'}</dd>
        </div>
      </dl>
      <p className={ui.muted}>Online payments and invoicing are coming soon.</p>
    </Card>
  );
};
