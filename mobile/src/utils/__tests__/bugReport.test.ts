import {
  bugReportReducer,
  bugReportError,
  toTicketRequest,
  describeTicketContext,
  EMPTY_BUG_REPORT,
} from '@indy-kitty/shared';

describe('bug report form', () => {
  it('patches and resets the draft', () => {
    const edited = bugReportReducer(EMPTY_BUG_REPORT, { type: 'patch', patch: { title: 'Crash', severity: 'blocking' } });
    expect(edited).toMatchObject({ title: 'Crash', severity: 'blocking', description: '' });
    expect(bugReportReducer(edited, { type: 'reset' })).toEqual(EMPTY_BUG_REPORT);
  });

  it('needs a short summary', () => {
    expect(bugReportError({ ...EMPTY_BUG_REPORT, title: '  ab ' })).toMatch(/few words/);
    expect(bugReportError({ ...EMPTY_BUG_REPORT, title: 'x'.repeat(201) })).toMatch(/under 200/);
    expect(bugReportError({ ...EMPTY_BUG_REPORT, title: 'Calendar crashes' })).toBeNull();
  });

  it('trims the request and drops empty optional fields', () => {
    const request = toTicketRequest({ title: ' Crash ', description: '  ', expected: ' See it ', severity: 'minor' }, { platform: 'ios' });
    expect(request).toEqual({ title: 'Crash', description: undefined, expected: 'See it', severity: 'minor', context: { platform: 'ios' } });
  });

  it('describes what is attached', () => {
    expect(describeTicketContext({ platform: 'android', appVersion: '1.2.0', screen: 'Calendar', device: 'android 34' })).toBe('Android · v1.2.0 · Calendar · android 34');
    expect(describeTicketContext({ platform: 'web' })).toBe('Web');
  });
});
