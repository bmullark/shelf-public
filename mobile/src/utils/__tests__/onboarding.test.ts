import {
  initialOnboardingState,
  needsOnboarding,
  nextSteps,
  onboardingReducer,
  planReminderPreference,
  starterLists,
} from '../onboarding';

describe('onboardingReducer', () => {
  it('moves between steps within bounds', () => {
    let s = onboardingReducer(initialOnboardingState, { type: 'back' });
    expect(s.stepIndex).toBe(0);
    for (let i = 0; i < 10; i++) s = onboardingReducer(s, { type: 'next' });
    expect(s.stepIndex).toBe(3);
  });

  it('toggles use cases', () => {
    let s = onboardingReducer(initialOnboardingState, { type: 'toggleUseCase', useCase: 'household' });
    expect(s.useCases).toEqual(['household']);
    s = onboardingReducer(s, { type: 'toggleUseCase', useCase: 'household' });
    expect(s.useCases).toEqual([]);
  });

  it('accepting a coach records the name and selects training once', () => {
    let s = onboardingReducer(initialOnboardingState, { type: 'coachAccepted', coachName: 'Jordan' });
    s = onboardingReducer(s, { type: 'coachAccepted', coachName: 'Jordan' });
    expect(s.coachName).toBe('Jordan');
    expect(s.useCases).toEqual(['training']);
  });
});

describe('needsOnboarding', () => {
  it('is true only when the account is flagged pending', () => {
    expect(needsOnboarding({ onboarding: { pending: true } })).toBe(true);
    expect(needsOnboarding({ onboarding: { pending: false } })).toBe(false);
    expect(needsOnboarding({})).toBe(false);
    expect(needsOnboarding(null)).toBe(false);
  });
});

describe('starterLists', () => {
  it('creates a shopping list only when shopping is picked', () => {
    expect(starterLists(['shopping', 'tasks'])).toEqual([{ name: 'Shopping', type: 'shopping' }]);
    expect(starterLists(['training', 'household'])).toEqual([]);
  });
});

describe('planReminderPreference', () => {
  it('maps the choice to the dailyPlanReminder preference', () => {
    expect(planReminderPreference('evening')).toEqual({ enabled: true, time: 'evening' });
    expect(planReminderPreference('off')).toEqual({ enabled: false, time: 'morning' });
  });
});

describe('nextSteps', () => {
  it('points coached users at their coach programme', () => {
    expect(nextSteps(['training'], true)).toEqual(['coachProgramme', 'planDay']);
  });

  it('offers building a programme and household setup', () => {
    expect(nextSteps(['household', 'training'], false)).toEqual(['buildProgramme', 'household', 'planDay']);
  });

  it('always ends with planning the day', () => {
    expect(nextSteps([], false)).toEqual(['planDay']);
  });
});
