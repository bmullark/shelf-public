const { createNotification } = require('./notificationService');

/** Tell a client their trainer assigned them a programme (deep-links to it). */
async function sendProgrammeAssignedNotification(clientUserId, list, trainer) {
  return createNotification({
    recipientId: clientUserId,
    type: 'programme_assigned',
    title: 'New programme from your coach',
    message: `${trainer.name} assigned you "${list.name}"`,
    data: { listId: list._id.toString(), trainerId: trainer._id.toString() },
    actionType: 'view_list',
  });
}

/** Ask an existing user to accept a trainer; deep-links to the invite screen. */
async function sendTrainerInvitationNotification(recipientId, trainer, token) {
  return createNotification({
    recipientId,
    type: 'trainer_invitation',
    title: `${trainer.name} wants to coach you`,
    message: 'Accept to receive their programmes and share your workout progress with them.',
    data: { token, trainerId: trainer._id.toString() },
    actionType: 'view_invitation',
  });
}

module.exports = { sendProgrammeAssignedNotification, sendTrainerInvitationNotification };
