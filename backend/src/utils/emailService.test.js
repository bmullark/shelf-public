// Runs without RESEND_API_KEY, so the service must degrade to a no-op rather than
// attempting outbound calls or throwing.
const emailService = require('./emailService');

describe('emailService (unconfigured)', () => {
  it('reports it is not configured', () => {
    expect(emailService.isConfigured()).toBe(false);
  });

  it('skips sendEmail without throwing', async () => {
    const result = await emailService.sendEmail({
      to: 'nobody@example.com',
      subject: 'Hi',
      html: '<p>Hi</p>',
    });
    expect(result).toEqual({ skipped: true });
  });

  it('skips invite emails without throwing', async () => {
    const result = await emailService.sendInviteEmail({
      to: 'nobody@example.com',
      inviterName: 'Alex',
      type: 'group',
      groupName: 'Flatmates',
      url: 'shelf://invite/abc',
    });
    expect(result).toEqual({ skipped: true });
  });

  it('skips trainer invite emails without throwing', async () => {
    const result = await emailService.sendTrainerInviteEmail({
      to: 'nobody@example.com',
      trainerName: 'Jordan',
      url: 'shelf://invite/abc',
      hasAccount: false,
    });
    expect(result).toEqual({ skipped: true });
  });

  it('skips notification emails without throwing', async () => {
    const result = await emailService.sendNotificationEmail({
      to: 'nobody@example.com',
      title: 'New task',
      message: 'You were assigned a task',
    });
    expect(result).toEqual({ skipped: true });
  });
});
