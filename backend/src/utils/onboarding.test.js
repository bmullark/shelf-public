const { onboardingCompletion } = require('./onboarding');

describe('onboardingCompletion', () => {
  const now = new Date('2026-12-01T09:00:00Z');

  it('marks onboarding done with the chosen use cases', () => {
    expect(onboardingCompletion({ completed: true, useCases: ['training', 'shopping'] }, now)).toEqual({
      'onboarding.pending': false,
      'onboarding.completedAt': now,
      'onboarding.useCases': ['training', 'shopping'],
    });
  });

  it('drops unknown and duplicate use cases', () => {
    const update = onboardingCompletion({ completed: true, useCases: ['training', 'admin', 'training'] }, now);
    expect(update['onboarding.useCases']).toEqual(['training']);
  });

  it('treats a skip (no use cases) as completed', () => {
    expect(onboardingCompletion({ completed: true }, now)['onboarding.useCases']).toEqual([]);
  });

  it('changes nothing unless completed is true', () => {
    expect(onboardingCompletion({ completed: false })).toEqual({});
    expect(onboardingCompletion({ useCases: ['training'] })).toEqual({});
    expect(onboardingCompletion()).toEqual({});
  });
});
