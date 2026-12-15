import type { CreateTicketRequest, TicketContext, TicketSeverity, TicketStatus } from '../types';

/** The bug report form, shared by web and mobile (use with `useReducer`). */
export interface BugReportDraft {
  title: string;
  description: string;
  expected: string;
  severity: TicketSeverity;
}

export const EMPTY_BUG_REPORT: BugReportDraft = { title: '', description: '', expected: '', severity: 'annoying' };

export type BugReportAction = { type: 'patch'; patch: Partial<BugReportDraft> } | { type: 'reset' };

export const bugReportReducer = (state: BugReportDraft, action: BugReportAction): BugReportDraft =>
  action.type === 'reset' ? EMPTY_BUG_REPORT : { ...state, ...action.patch };

export const SEVERITY_OPTIONS: { value: TicketSeverity; label: string; hint: string }[] = [
  { value: 'minor', label: 'Small thing', hint: 'Looks off, but I can carry on' },
  { value: 'annoying', label: 'Gets in the way', hint: 'I can work around it' },
  { value: 'blocking', label: 'Can’t continue', hint: 'Something I need doesn’t work' },
];

export const BUG_TITLE_MAX = 200;

/** The problem with the draft, or null when it can be sent. */
export const bugReportError = (draft: BugReportDraft): string | null => {
  const title = draft.title.trim();
  if (title.length < 3) return 'Say in a few words what went wrong.';
  if (title.length > BUG_TITLE_MAX) return `Keep the summary under ${BUG_TITLE_MAX} characters.`;
  return null;
};

export const toTicketRequest = (draft: BugReportDraft, context: TicketContext): CreateTicketRequest => ({
  title: draft.title.trim(),
  description: draft.description.trim() || undefined,
  expected: draft.expected.trim() || undefined,
  severity: draft.severity,
  context,
});

/** "Web · /lists/123 · Chrome on macOS": shown so the reporter knows what's attached. */
export const describeTicketContext = (c: TicketContext): string =>
  [c.platform === 'web' ? 'Web' : c.platform === 'ios' ? 'iPhone' : 'Android', c.appVersion && `v${c.appVersion}`, c.screen, c.device]
    .filter(Boolean)
    .join(' · ');

export const TICKET_STATUS_LABEL: Record<TicketStatus, string> = {
  new: 'Received',
  triaging: 'Being looked at',
  valid: 'Confirmed',
  invalid: 'Not a bug',
  needs_info: 'Needs more detail',
  fix_proposed: 'Fix in review',
  fixed: 'Fixed',
  closed: 'Closed',
};
