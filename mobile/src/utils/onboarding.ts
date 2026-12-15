import type { OnboardingUseCase, PlanReminderChoice, User } from '@indy-kitty/shared';

export const ONBOARDING_STEPS = ['welcome', 'useCases', 'reminders', 'done'] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export interface OnboardingState {
  stepIndex: number;
  useCases: OnboardingUseCase[];
  reminder: PlanReminderChoice;
  /** Name of the coach accepted during the wizard, if any. */
  coachName: string | null;
}

export type OnboardingAction =
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'toggleUseCase'; useCase: OnboardingUseCase }
  | { type: 'setReminder'; reminder: PlanReminderChoice }
  | { type: 'coachAccepted'; coachName: string };

export const initialOnboardingState: OnboardingState = {
  stepIndex: 0,
  useCases: [],
  reminder: 'morning',
  coachName: null,
};

export function onboardingReducer(state: OnboardingState, action: OnboardingAction): OnboardingState {
  switch (action.type) {
    case 'next':
      return { ...state, stepIndex: Math.min(state.stepIndex + 1, ONBOARDING_STEPS.length - 1) };
    case 'back':
      return { ...state, stepIndex: Math.max(state.stepIndex - 1, 0) };
    case 'toggleUseCase':
      return {
        ...state,
        useCases: state.useCases.includes(action.useCase)
          ? state.useCases.filter((u) => u !== action.useCase)
          : [...state.useCases, action.useCase],
      };
    case 'setReminder':
      return { ...state, reminder: action.reminder };
    case 'coachAccepted':
      return {
        ...state,
        coachName: action.coachName,
        useCases: state.useCases.includes('training') ? state.useCases : [...state.useCases, 'training'],
      };
  }
}

/** New accounts get the wizard once; older accounts have no `pending` flag. */
export const needsOnboarding = (user: Pick<User, 'onboarding'> | null | undefined): boolean =>
  user?.onboarding?.pending === true;

/** Lists created when the wizard finishes. Everyone already has a To Do list. */
export function starterLists(useCases: OnboardingUseCase[]): Array<{ name: string; type: 'shopping' }> {
  return useCases.includes('shopping') ? [{ name: 'Shopping', type: 'shopping' }] : [];
}

/** `dailyPlanReminder` preference for the reminder step. */
export function planReminderPreference(choice: PlanReminderChoice) {
  return choice === 'off'
    ? { enabled: false, time: 'morning' as const }
    : { enabled: true, time: choice };
}

export type NextStepKey = 'coachProgramme' | 'buildProgramme' | 'household' | 'planDay';

/** Suggested first actions on the last step, in order. Always ends with planning the day. */
export function nextSteps(useCases: OnboardingUseCase[], coachAccepted: boolean): NextStepKey[] {
  const steps: NextStepKey[] = [];
  if (coachAccepted) steps.push('coachProgramme');
  else if (useCases.includes('training')) steps.push('buildProgramme');
  if (useCases.includes('household')) steps.push('household');
  steps.push('planDay');
  return steps;
}
