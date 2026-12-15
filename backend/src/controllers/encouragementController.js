const Encouragement = require('../models/Encouragement');
const CircleMoment = require('../models/CircleMoment');
const User = require('../models/User');
const { NOTE_TTL_DAYS } = require('../models/Encouragement');
const { projectFor, viewableShares, PERSON_FIELDS } = require('../utils/circleService');
const { momentVisible } = require('../utils/circleCelebrations');
const { isQuietTime, isPaused, todayIn, idOf } = require('../utils/circleProjection');
const { notifyCheer, notifyPlanNote, notifyNudge } = require('../utils/circleNotifications');

// Cheers, plan notes and nudges. You can only encourage someone whose day you
// can see; what they've switched off is dropped quietly so the sender never
// learns it. See docs/features/circle.md.

const RECEIVE_KEY = { cheer: 'cheers', plan_note: 'planNotes', nudge: 'nudges' };
const DAY_MS = 24 * 60 * 60 * 1000;

const fail = (res, status, error) => res.status(status).json({ error });

const notify = (fn) => fn().catch((error) => console.error('encouragement notification failed', error));

// POST /api/encouragements
async function sendEncouragement(req, res, next) {
  try {
    const sender = req.user;
    const { to, kind, task, moment: momentId, emoji, template, text = '' } = req.body;
    if (idOf(to) === idOf(sender._id)) return fail(res, 400, 'You can’t encourage yourself');

    const recipient = await User.findById(to).select('name circlePreferences');
    if (!recipient) return fail(res, 404, 'Nothing shared with you');
    const prefs = recipient.circlePreferences || {};
    let day = kind === 'nudge' ? todayIn(prefs.timezone || 'UTC') : req.body.day;

    let moment = null;
    if (kind === 'cheer' && momentId) {
      moment = await CircleMoment.findOne({ _id: momentId, owner: to });
      if (!moment || !momentVisible(moment, await viewableShares(to, sender._id))) return fail(res, 404, 'Nothing shared with you');
      day = moment.day;
    }

    const view = moment ? null : await projectFor(to, sender._id, day);
    if (!moment && !view) return fail(res, 404, 'Nothing shared with you');

    if (kind === 'cheer' && task) {
      const item = view.items.find((i) => i.task === idOf(task));
      if (!item || item.status !== 'done') return fail(res, 400, 'Only done items can be cheered');
    }
    if (kind === 'plan_note' && !text.trim()) return fail(res, 400, 'Write a note');

    const accepting = prefs.receive?.[RECEIVE_KEY[kind]] !== false && !isPaused(prefs.pausedUntil);
    if (!accepting) return res.status(202).json({ delivered: false });
    const quiet = isQuietTime(prefs);

    if (kind === 'cheer') {
      const targetKey = moment ? `moment:${moment._id}` : task ? `task:${task}` : `date:${day}`;
      const existing = await Encouragement.findOne({ from: sender._id, targetKey });
      if (existing) {
        existing.emoji = emoji;
        await existing.save();
        return res.json({ delivered: true, encouragement: existing });
      }
      const cheer = await Encouragement.create({ from: sender._id, to, kind, day, task: task || null, targetKey, emoji });
      notify(() => notifyCheer(to, sender, day, quiet));
      return res.status(201).json({ delivered: true, encouragement: cheer });
    }

    if (kind === 'nudge' && (await Encouragement.exists({ from: sender._id, to, kind: 'nudge', day }))) {
      return fail(res, 429, `You’ve already nudged ${recipient.name} today`);
    }

    const encouragement = await Encouragement.create({
      from: sender._id,
      to,
      kind,
      day,
      targetKey: `date:${day}`,
      template: kind === 'nudge' ? template : null,
      text: text.trim(),
      expiresAt: new Date(Date.now() + NOTE_TTL_DAYS * DAY_MS),
    });
    notify(() => (kind === 'nudge'
      ? notifyNudge(to, sender, template, text.trim(), quiet)
      : notifyPlanNote(to, sender, text.trim(), day, quiet)));
    return res.status(201).json({ delivered: true, encouragement });
  } catch (error) {
    if (error?.code === 11000) return fail(res, 429, 'Already sent today');
    return next(error);
  }
}

// GET /api/encouragements?day= — that day's cheers on my plan, plus notes and nudges I haven't dismissed.
async function getEncouragements(req, res, next) {
  try {
    const { day } = req.query;
    const encouragements = await Encouragement.find({
      to: req.user._id,
      $or: [{ day }, { kind: { $in: ['plan_note', 'nudge'] }, seenAt: null }],
    })
      .populate('from', PERSON_FIELDS)
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ encouragements });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/encouragements/:id/seen — dismiss a note or nudge.
async function markSeen(req, res, next) {
  try {
    const encouragement = await Encouragement.findOne({ _id: req.params.id, to: req.user._id });
    if (!encouragement) return fail(res, 404, 'Not found');
    encouragement.seenAt = new Date();
    await encouragement.save();
    return res.json({ encouragement });
  } catch (error) {
    return next(error);
  }
}

module.exports = { sendEncouragement, getEncouragements, markSeen };
