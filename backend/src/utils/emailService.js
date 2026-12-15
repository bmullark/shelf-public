const { Resend } = require('resend');
const config = require('../config');

// Lazily construct the client; when no API key is set the service degrades to a
// no-op so local/dev/test environments never make outbound calls or fail.
const resend = config.resend.apiKey ? new Resend(config.resend.apiKey) : null;

// Minimal HTML shell shared by all transactional emails.
function wrap(bodyHtml) {
  return `<!doctype html><html><body style="margin:0;background:#f5f5f7;padding:24px;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1a1a1a;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      ${bodyHtml}
      <p style="margin-top:32px;font-size:12px;color:#8a8a8f;">Sent by ${config.appName}.</p>
    </div>
  </body></html>`;
}

function button(url, label) {
  return `<a href="${url}" style="display:inline-block;background:#6d28d9;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;">${label}</a>`;
}

// Send a transactional email. Returns { skipped: true } when email isn't configured.
async function sendEmail({ to, subject, html, text }) {
  if (!resend) {
    console.warn(`[emailService] RESEND_API_KEY not set — skipping email to ${to} ("${subject}")`);
    return { skipped: true };
  }
  const { data, error } = await resend.emails.send({
    from: config.resend.from,
    to,
    subject,
    html,
    text,
  });
  if (error) {
    throw new Error(error.message || 'Email send failed');
  }
  return data;
}

// Invite email for a shareable Invitation (contact or group).
async function sendInviteEmail({ to, inviterName, type, groupName, url }) {
  const who = inviterName || 'Someone';
  const isGroup = type === 'group';
  const subject = isGroup
    ? `${who} invited you to join ${groupName || 'a group'} on ${config.appName}`
    : `${who} invited you to connect on ${config.appName}`;
  const lead = isGroup
    ? `<strong>${who}</strong> invited you to join <strong>${groupName || 'their group'}</strong> on ${config.appName}.`
    : `<strong>${who}</strong> wants to connect with you on ${config.appName}.`;
  const html = wrap(`
    <h1 style="font-size:20px;margin:0 0 16px;">${isGroup ? 'Group invitation' : 'Contact request'}</h1>
    <p style="font-size:15px;line-height:1.5;margin:0 0 24px;">${lead}</p>
    ${button(url, isGroup ? 'Join the group' : 'Accept invitation')}
    <p style="margin-top:24px;font-size:13px;color:#8a8a8f;">Or paste this link into your browser:<br/>${url}</p>
  `);
  const text = `${lead.replace(/<[^>]+>/g, '')}\n\n${url}`;
  return sendEmail({ to, subject, html, text });
}

// Trainer invite: an existing user is asked to open the app and accept; a new
// user is asked to create an account first (the link carries the invite).
async function sendTrainerInviteEmail({ to, trainerName, url, hasAccount }) {
  const who = trainerName || 'Your coach';
  const subject = `${who} wants to coach you on ${config.appName}`;
  const lead = `<strong>${who}</strong> invited you to train with them on ${config.appName}. Once you accept, the programmes they set for you appear in the app and they can follow your progress.`;
  const html = wrap(`
    <h1 style="font-size:20px;margin:0 0 16px;">Coaching invitation</h1>
    <p style="font-size:15px;line-height:1.5;margin:0 0 24px;">${lead}</p>
    ${button(url, hasAccount ? 'Review invitation' : 'Create your account')}
    <p style="margin-top:24px;font-size:13px;color:#8a8a8f;">Or paste this link into your browser:<br/>${url}</p>
  `);
  const text = `${lead.replace(/<[^>]+>/g, '')}\n\n${url}`;
  return sendEmail({ to, subject, html, text });
}

// Email mirror of an in-app notification (used when the user opts into email).
async function sendNotificationEmail({ to, title, message }) {
  const html = wrap(`
    <h1 style="font-size:20px;margin:0 0 16px;">${title}</h1>
    <p style="font-size:15px;line-height:1.5;margin:0;">${message}</p>
  `);
  return sendEmail({ to, subject: title, html, text: message });
}

module.exports = {
  isConfigured: () => !!resend,
  sendEmail,
  sendInviteEmail,
  sendTrainerInviteEmail,
  sendNotificationEmail,
};
