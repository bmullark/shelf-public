const KIND_LABEL = {
  session: 'PT session',
  assessment: 'Assessment',
  check_in: 'Check-in',
  consultation: 'Consultation',
};

// Pure: request fields → Task data for a trainer appointment. Both start fields
// carry epoch-ms strings (the Task convention) so calendar + daily plan pick it up.
function buildAppointmentTask({
  startTime,
  durationMinutes = 60,
  kind = 'session',
  title,
  location = '',
  notes = '',
  trainerId,
  trainerClient,
  clientUserId,
}) {
  const startMs = String(new Date(startTime).getTime());
  const label = KIND_LABEL[kind] || KIND_LABEL.session;
  const assignees = clientUserId ? [trainerId, clientUserId] : [trainerId];

  return {
    title: (title && title.trim()) || `${label} — ${trainerClient.name}`,
    description: notes,
    owner: trainerId,
    assignees,
    assigneeStatus: Object.fromEntries(assignees.map((id) => [String(id), 'accepted'])),
    state: 'todo',
    startTime: startMs,
    deadline: startMs,
    effort: durationMinutes,
    metadata: {
      appointment: {
        trainerClient: trainerClient._id,
        durationMinutes,
        location,
        kind: KIND_LABEL[kind] ? kind : 'session',
        notes,
      },
    },
  };
}

module.exports = { buildAppointmentTask, KIND_LABEL };
