import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useGetTicketsQuery, TICKET_STATUS_LABEL, describeTicketContext, type TicketStatus } from '@indy-kitty/shared';
import { PageHeader, uiStyles as ui } from '../../components/ui';
import styles from '../../components/admin/Admin.module.css';

const FILTERS: (TicketStatus | 'all')[] = ['all', 'new', 'valid', 'needs_info', 'fix_proposed', 'invalid', 'fixed', 'closed'];

/** Bug reports and what triage made of them (docs/features/bug-reports.md). */
export const AdminTickets = () => {
  const [status, setStatus] = useState<TicketStatus | 'all'>('all');
  const { data, isError } = useGetTicketsQuery(status === 'all' ? undefined : status);
  const tickets = data?.tickets ?? [];

  return (
    <div className={ui.page}>
      <PageHeader
        eyebrow="Admin"
        title="Bug reports"
        subtitle={<Link to="/admin">Users</Link>}
        actions={
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as TicketStatus | 'all')}>
            {FILTERS.map((f) => (
              <option key={f} value={f}>{f === 'all' ? 'All' : TICKET_STATUS_LABEL[f]}</option>
            ))}
          </select>
        }
      />
      {isError && <p className={ui.error}>Could not load tickets.</p>}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Report</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Assessment</th>
              <th>Fix</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.number}>
                <td>{t.number}</td>
                <td>
                  <strong>{t.title}</strong>
                  <br />
                  <small>{describeTicketContext(t.context)}</small>
                </td>
                <td>{t.severity}</td>
                <td>{TICKET_STATUS_LABEL[t.status]}</td>
                <td>
                  {t.assessment ? (
                    <>
                      {t.assessment.summary}
                      <br />
                      <small>by {t.assessment.assessedBy}{t.assessment.suspectedArea ? ` · ${t.assessment.suspectedArea}` : ''}</small>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {t.fix?.prUrl ? <a href={t.fix.prUrl} target="_blank" rel="noreferrer">PR</a> : t.fix?.issueUrl ? <a href={t.fix.issueUrl} target="_blank" rel="noreferrer">Issue</a> : '—'}
                </td>
              </tr>
            ))}
            {tickets.length === 0 && (
              <tr>
                <td colSpan={6}>No tickets.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
