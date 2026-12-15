import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';
import {
  DoneStep,
  OnboardingProvider,
  RemindersStep,
  UseCasesStep,
  WelcomeStep,
  useOnboarding,
} from '../components/onboarding';
import { useFinishOnboarding } from '../hooks/useFinishOnboarding';
import { ONBOARDING_STEPS } from '../utils/onboarding';

/** First-launch welcome wizard for new accounts (docs/features/onboarding.md). */
export const WelcomeWizardScreen: React.FC = () => (
  <OnboardingProvider>
    <WelcomeWizard />
  </OnboardingProvider>
);

const WelcomeWizard: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, step, dispatch } = useOnboarding();
  const { finish, busy } = useFinishOnboarding();
  const isDone = step === 'done';

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg, paddingTop: insets.top }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', gap: theme.spacing.xs }} accessibilityLabel={`Step ${state.stepIndex + 1} of ${ONBOARDING_STEPS.length}`}>
          {ONBOARDING_STEPS.map((s, i) => (
            <View
              key={s}
              style={{
                width: 24,
                height: 4,
                borderRadius: 2,
                backgroundColor: i <= state.stepIndex ? theme.roles.accent : theme.roles.borderStrong,
              }}
            />
          ))}
        </View>
        {!isDone && (
          <Pressable onPress={() => finish(null, null)} disabled={busy} accessibilityRole="button" hitSlop={12}>
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Skip</Text>
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xl }}>
        {step === 'welcome' && <WelcomeStep />}
        {step === 'useCases' && <UseCasesStep />}
        {step === 'reminders' && <RemindersStep />}
        {isDone && <DoneStep onFinish={(next) => finish(state, next)} busy={busy} />}
      </ScrollView>

      <View
        style={{
          flexDirection: 'row',
          gap: theme.spacing.sm,
          padding: theme.spacing.lg,
          paddingBottom: insets.bottom + theme.spacing.md,
        }}
      >
        {state.stepIndex > 0 && (
          <Button variant="secondary" onPress={() => dispatch({ type: 'back' })} disabled={busy}>
            Back
          </Button>
        )}
        <View style={{ flex: 1 }}>
          {isDone ? (
            <Button variant="ghost" fullWidth onPress={() => finish(state, null)} loading={busy}>
              Go to Today
            </Button>
          ) : (
            <Button fullWidth onPress={() => dispatch({ type: 'next' })}>
              {step === 'welcome' ? 'Get started' : 'Next'}
            </Button>
          )}
        </View>
      </View>
    </View>
  );
};
