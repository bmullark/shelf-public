import { useState } from 'react';
import { showDialog } from '@indy-kitty/ui-primitives';

import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  setUser,
  useCompleteOnboardingMutation,
  useCreateListMutation,
  useUpdateNotificationPreferencesMutation,
} from '@indy-kitty/shared';
import { useAppDispatch } from '../store/hooks';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { planReminderPreference, starterLists, type NextStepKey, type OnboardingState } from '../utils/onboarding';

type Nav = NativeStackNavigationProp<RootStackParamList>;

const todayISO = () => new Date().toISOString().split('T')[0];

/** Where each suggested next step lands, on top of the tabs so Back returns to Today. */
function resetTo(navigation: Nav, next: NextStepKey | null) {
  const tabs = (params?: { openPlanWizard: boolean; planDate: string }) => ({
    name: 'Tabs' as const,
    params: { screen: 'TodayTab' as const, params },
  });
  switch (next) {
    case 'buildProgramme':
      return navigation.reset({ index: 1, routes: [tabs(), { name: 'WorkoutBuilder', params: {} }] });
    case 'household':
      return navigation.reset({ index: 1, routes: [tabs(), { name: 'HouseholdWizard' }] });
    case 'planDay':
      return navigation.reset({ index: 0, routes: [tabs({ openPlanWizard: true, planDate: todayISO() })] });
    default:
      return navigation.reset({ index: 0, routes: [tabs()] });
  }
}

/**
 * Saves the wizard's choices and marks onboarding complete. Starter lists and the
 * reminder are best-effort; only marking complete must succeed (or the wizard
 * would show again next launch).
 */
export function useFinishOnboarding() {
  const navigation = useNavigation<Nav>();
  const dispatch = useAppDispatch();
  const [createList] = useCreateListMutation();
  const [updatePrefs] = useUpdateNotificationPreferencesMutation();
  const [completeOnboarding] = useCompleteOnboardingMutation();
  const [busy, setBusy] = useState(false);

  const finish = async (state: OnboardingState | null, next: NextStepKey | null) => {
    setBusy(true);
    try {
      if (state) {
        await Promise.allSettled([
          ...starterLists(state.useCases).map((l) => createList(l).unwrap()),
          updatePrefs({ preferences: { dailyPlanReminder: planReminderPreference(state.reminder) } }).unwrap(),
        ]);
      }
      const { user } = await completeOnboarding({ completed: true, useCases: state?.useCases ?? [] }).unwrap();
      dispatch(setUser(user));
      resetTo(navigation, next);
    } catch {
      showDialog('Something went wrong', 'Could not save your choices. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return { finish, busy };
}
