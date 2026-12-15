const { buildAppointmentTask } = require('./appointment');

const base = {
  startTime: '2026-11-20T09:00:00.000Z',
  trainerId: 'trainer1',
  trainerClient: { _id: 'tc1', name: 'Alex' },
};

describe('buildAppointmentTask', () => {
  it('creates a dated task assigned to trainer and linked client', () => {
    const task = buildAppointmentTask({ ...base, clientUserId: 'client1', durationMinutes: 45, location: 'Gym' });
    const ms = String(Date.parse(base.startTime));
    expect(task).toMatchObject({
      title: 'PT session — Alex',
      owner: 'trainer1',
      assignees: ['trainer1', 'client1'],
      startTime: ms,
      deadline: ms,
      effort: 45,
    });
    expect(task.assigneeStatus).toEqual({ trainer1: 'accepted', client1: 'accepted' });
    expect(task.metadata.appointment).toMatchObject({ trainerClient: 'tc1', kind: 'session', location: 'Gym' });
  });

  it('only assigns the trainer when the client has no account', () => {
    expect(buildAppointmentTask({ ...base, clientUserId: null }).assignees).toEqual(['trainer1']);
  });

  it('honours a custom title and falls back to session for unknown kinds', () => {
    const task = buildAppointmentTask({ ...base, title: ' Knee check ', kind: 'bogus' });
    expect(task.title).toBe('Knee check');
    expect(task.metadata.appointment.kind).toBe('session');
  });

  it('labels the default title by kind', () => {
    expect(buildAppointmentTask({ ...base, kind: 'assessment' }).title).toBe('Assessment — Alex');
  });
});
