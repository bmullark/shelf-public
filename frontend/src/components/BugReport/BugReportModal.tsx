import { useEffect, useReducer, useState } from 'react';
import {
  useCreateTicketMutation,
  bugReportReducer,
  bugReportError,
  toTicketRequest,
  describeTicketContext,
  EMPTY_BUG_REPORT,
  type TicketContext,
} from '@indy-kitty/shared';
import { BugReportFields } from './BugReportFields';
import { buttonClass, cx } from '../ui';
import styles from './BugReport.module.css';

const webContext = (): TicketContext => ({
  platform: 'web',
  appVersion: process.env.REACT_APP_VERSION || undefined,
  screen: window.location.pathname,
  device: navigator.userAgent.slice(0, 300),
});

/** "Report a bug": a short form that files a ticket for triage. */
export const BugReportModal = ({ onClose }: { onClose: () => void }) => {
  const [draft, dispatch] = useReducer(bugReportReducer, EMPTY_BUG_REPORT);
  const [createTicket, { isLoading }] = useCreateTicketMutation();
  const [problem, setProblem] = useState<string | null>(null);
  const [sentNumber, setSentNumber] = useState<number | null>(null);
  const [context] = useState(webContext);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const invalid = bugReportError(draft);
    if (invalid) return setProblem(invalid);
    setProblem(null);
    try {
      const { ticket } = await createTicket(toTicketRequest(draft, context)).unwrap();
      setSentNumber(ticket.number);
      dispatch({ type: 'reset' });
    } catch (err) {
      const apiError = err as { data?: { error?: string } };
      setProblem(apiError.data?.error || 'Couldn’t send that. Try again in a moment.');
    }
  };

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="bug-report-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="bug-report-title" className={styles.title}>Report a bug</h2>

        {sentNumber != null ? (
          <div className={styles.sent} role="status">
            <p>Thanks! That’s ticket <strong>#{sentNumber}</strong>. It’ll be checked and, if it’s a real bug, a fix will be proposed.</p>
            <button type="button" className={cx(buttonClass({ variant: 'primary' }), styles.primary)} onClick={onClose}>Done</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className={styles.form} noValidate>
            <BugReportFields draft={draft} onChange={(patch) => dispatch({ type: 'patch', patch })} />
            <p className={styles.context}>Also sent: {describeTicketContext(context)}</p>
            {problem && <p className={styles.problem} role="alert">{problem}</p>}
            <div className={styles.actions}>
              <button type="button" className={cx(buttonClass({ variant: 'secondary' }), styles.secondary)} onClick={onClose}>Cancel</button>
              <button type="submit" className={cx(buttonClass({ variant: 'primary' }), styles.primary)} disabled={isLoading}>{isLoading ? 'Sending…' : 'Send report'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
