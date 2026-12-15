import React from 'react';
import { View } from 'react-native';
import { CalendarCheck, Dumbbell, Home, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { nextSteps, type NextStepKey } from '../../utils/onboarding';
import { StepHeading } from './StepHeading';
import { OptionCard } from './OptionCard';
import { useOnboarding } from './OnboardingContext';

const COPY: Record<NextStepKey, { icon: LucideIcon; title: string; subtitle: (coach: string | null) => string }> = {
  coachProgramme: {
    icon: Dumbbell,
    title: 'See your training',
    subtitle: (coach) => `${coach ?? 'Your coach'}'s programme is on Today, ready to start`,
  },
  buildProgramme: { icon: Dumbbell, title: 'Build your first programme', subtitle: () => 'Sessions and exercises you can log' },
  household: { icon: Home, title: 'Set up your household', subtitle: () => 'Invite a partner or housemates and share chores' },
  planDay: { icon: CalendarCheck, title: 'Plan today', subtitle: () => 'Pick a few things to get done' },
};

/** Step 4: suggested first actions; choosing one finishes the wizard. */
export const DoneStep: React.FC<{ onFinish: (next: NextStepKey | null) => void; busy: boolean }> = ({ onFinish, busy }) => {
  const theme = useTheme();
  const { state } = useOnboarding();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <StepHeading title="You're all set" subtitle="Where do you want to start?" />
      {nextSteps(state.useCases, Boolean(state.coachName)).map((key) => {
        const c = COPY[key];
        return (
          <OptionCard
            key={key}
            icon={c.icon}
            title={c.title}
            subtitle={c.subtitle(state.coachName)}
            selected={false}
            role="button"
            onPress={() => !busy && onFinish(key)}
          />
        );
      })}
    </View>
  );
};
