const Notification = require('../models/Notification');
const { createNotification } = require('./notificationService');

// Notifications for encouragements (docs/features/circle.md). Cheers are
// bundled: one unread digest per hour, "Sam and 2 others cheered your day".

const CHEER_DIGEST_MS = 60 * 60 * 1000;

const NUDGE_LABELS = {
  thinking_of_you: 'Thinking of you today',
  you_got_this: 'You’ve got this 💪',
  walk_later: 'Fancy a walk later?',
  how_is_it_going: 'How’s today going?',
};

const cheerMessage = (names) => {
  if (names.length === 1) return `${names[0]} cheered your day`;
  if (names.length === 2) return `${names[0]} and ${names[1]} cheered your day`;
  return `${names[0]} and ${names.length - 1} others cheered your day`;
};

async function notifyCheer(recipientId, sender, day, quiet) {
  const existing = await Notification.findOne({
    recipient: recipientId,
    type: 'cheer_received',
    read: false,
    createdAt: { $gte: new Date(Date.now() - CHEER_DIGEST_MS) },
  });
  if (existing) {
    const names = existing.data?.names || [];
    if (!names.includes(sender.name)) names.push(sender.name);
    existing.data = { ...existing.data, names, day };
    existing.message = cheerMessage(names);
    existing.markModified('data');
    return existing.save();
  }
  return createNotification({
    recipientId,
    type: 'cheer_received',
    title: 'Cheers',
    message: cheerMessage([sender.name]),
    data: { names: [sender.name], day },
    quiet,
  });
}

const notifyPlanNote = (recipientId, sender, text, day, quiet) =>
  createNotification({
    recipientId,
    type: 'plan_note_received',
    title: `Note from ${sender.name}`,
    message: text,
    data: { day, fromId: String(sender._id) },
    quiet,
  });

const notifyNudge = (recipientId, sender, template, text, quiet) =>
  createNotification({
    recipientId,
    type: 'nudge_received',
    title: `${sender.name} nudged you`,
    message: text ? `${NUDGE_LABELS[template]} — ${text}` : NUDGE_LABELS[template],
    data: { fromId: String(sender._id) },
    quiet,
  });

module.exports = { notifyCheer, notifyPlanNote, notifyNudge, cheerMessage, NUDGE_LABELS };
