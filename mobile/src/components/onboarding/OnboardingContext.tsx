import React, { createContext, useContext, useMemo, useReducer } from 'react';
import {
  initialOnboardingState,
  onboardingReducer,
  ONBOARDING_STEPS,
  type OnboardingAction,
  type OnboardingState,
  type OnboardingStep,
} from '../../utils/onboarding';

interface OnboardingContextValue {
  state: OnboardingState;
  step: OnboardingStep;
  dispatch: React.Dispatch<OnboardingAction>;
}

const OnboardingContext = createContext<OnboardingContextValue | null>(null);

/** Welcome wizard state shared by its steps (pattern: components/task-form). */
export const OnboardingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(onboardingReducer, initialOnboardingState);
  const value = useMemo(
    () => ({ state, dispatch, step: ONBOARDING_STEPS[state.stepIndex] }),
    [state]
  );
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
};

export const useOnboarding = (): OnboardingContextValue => {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error('useOnboarding must be used inside OnboardingProvider');
  return ctx;
};
