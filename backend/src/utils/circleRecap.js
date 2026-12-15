const Encouragement = require('../models/Encouragement');
const CircleMoment = require('../models/CircleMoment');
const Notification = require('../models/Notification');
const User = require('../models/User');
const WeeklyPlan = require('../models/WeeklyPlan');
const { createNotification } = require('./notificationService');
const { dateKey, idOf } = require('./circleProjection');

// The private Sunday recap (docs/features/circle.md): what your circle sent
// you this week and what you sent them. Only about you, never a comparison.

const times = (n) => (n === 1 ? 'once' : `${n} times`);

/** "Your circle cheered you 7 times · you cheered others 4 times · 2 notes and nudges · you celebrated 3 moments". */
const recapMessage = ({ cheersReceived, cheersGiven, notesReceived, moments }) => {
  const parts = [];
  if (cheersReceived) parts.push(`Your circle cheered you ${times(cheersReceived)}`);
  if (cheersGiven) parts.push(`${parts.length ? 'you' : 'You'} cheered others ${times(cheersGiven)}`);
  if (notesReceived) parts.push(`${notesReceived} ${notesReceived === 1 ? 'note or nudge' : 'notes and nudges'} came your way`);
  if (moments) parts.push(`${moments === 1 ? 'one moment' : `${moments} moments`} to celebrate`);
  return parts.length ? `${parts.join('; ')}.` : '';
};

const isEmpty = (counts) => Object.values(counts).every((n) => !n);

/** One person's counts for the week starting `weekStart` (a Monday, UTC). */
async function recapCounts(userId, weekStart, weekEnd) {
  const createdAt = { $gte: weekStart, $lte: weekEnd };
  const [cheersReceived, cheersGiven, notesReceived, moments] = await Promise.all([
    Encouragement.countDocuments({ to: userId, kind: 'cheer', createdAt }),
    Encouragement.countDocuments({ from: userId, kind: 'cheer', createdAt }),
    Encouragement.countDocuments({ to: userId, kind: { $in: ['plan_note', 'nudge'] }, createdAt }),
    CircleMoment.countDocuments({ owner: userId, createdAt }),
  ]);
  return { cheersReceived, cheersGiven, notesReceived, moments };
}

/** Sunday evening: a recap for everyone with circle activity this week who hasn't switched it off. */
async function sendCircleRecaps(now = new Date()) {
  const weekStart = WeeklyPlan.getWeekStart(now);
  const weekEnd = WeeklyPlan.getWeekEnd(weekStart);
  const createdAt = { $gte: weekStart, $lte: weekEnd };
  const [senders, recipients, owners] = await Promise.all([
    Encouragement.distinct('from', { createdAt }),
    Encouragement.distinct('to', { createdAt }),
    CircleMoment.distinct('owner', { createdAt }),
  ]);
  const ids = [...new Set([...senders, ...recipients, ...owners].map(idOf))];
  const users = await User.find({ _id: { $in: ids }, 'circlePreferences.weeklyRecap': { $ne: false } }).select('_id');
  let sent = 0;
  for (const user of users) {
    const counts = await recapCounts(user._id, weekStart, weekEnd);
    if (isEmpty(counts)) continue;
    await Notification.deleteMany({ recipient: user._id, type: 'circle_recap', read: false });
    await createNotification({
      recipientId: user._id,
      type: 'circle_recap',
      title: 'Your week in your circle',
      message: recapMessage(counts),
      data: { weekStart: dateKey(weekStart), ...counts },
      actionType: 'view_circle',
    }).catch((error) => console.error('circle recap failed', error));
    sent += 1;
  }
  return sent;
}

module.exports = { recapMessage, recapCounts, sendCircleRecaps };
