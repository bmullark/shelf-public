import { SEVERITY_OPTIONS, BUG_TITLE_MAX, type BugReportDraft } from '@indy-kitty/shared';
import styles from './BugReport.module.css';

interface BugReportFieldsProps {
  draft: BugReportDraft;
  onChange: (patch: Partial<BugReportDraft>) => void;
}

export const BugReportFields = ({ draft, onChange }: BugReportFieldsProps) => (
  <>
    <label className={styles.field}>
      What went wrong?
      <input
        value={draft.title}
        maxLength={BUG_TITLE_MAX}
        onChange={(e) => onChange({ title: e.target.value })}
        placeholder="e.g. The calendar is blank on Sundays"
        autoFocus
        required
      />
    </label>
    <label className={styles.field}>
      What were you doing? <span className={styles.optional}>Optional</span>
      <textarea
        rows={3}
        maxLength={5000}
        value={draft.description}
        onChange={(e) => onChange({ description: e.target.value })}
        placeholder="The steps just before it happened"
      />
    </label>
    <label className={styles.field}>
      What did you expect? <span className={styles.optional}>Optional</span>
      <textarea rows={2} maxLength={2000} value={draft.expected} onChange={(e) => onChange({ expected: e.target.value })} />
    </label>
    <fieldset className={styles.severity}>
      <legend>How much does it matter?</legend>
      {SEVERITY_OPTIONS.map((o) => (
        <label key={o.value} className={`${styles.severityOption} ${draft.severity === o.value ? styles.severityActive : ''}`}>
          <input type="radio" name="severity" value={o.value} checked={draft.severity === o.value} onChange={() => onChange({ severity: o.value })} />
          <span className={styles.severityLabel}>{o.label}</span>
          <span className={styles.severityHint}>{o.hint}</span>
        </label>
      ))}
    </fieldset>
  </>
);
