import React from 'react';
import { View } from 'react-native';
import { Dumbbell, Home, ListChecks, ShoppingCart } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import type { OnboardingUseCase } from '@indy-kitty/shared';
import { StepHeading } from './StepHeading';
import { OptionCard } from './OptionCard';
import { useOnboarding } from './OnboardingContext';

const OPTIONS: Array<{ useCase: OnboardingUseCase; icon: typeof Dumbbell; title: string; subtitle: string }> = [
  { useCase: 'training', icon: Dumbbell, title: 'Training', subtitle: 'Follow a programme and log your sets' },
  { useCase: 'household', icon: Home, title: 'Household', subtitle: 'Share chores with a partner or housemates' },
  { useCase: 'shopping', icon: ShoppingCart, title: 'Shopping', subtitle: 'A shared shopping list' },
  { useCase: 'tasks', icon: ListChecks, title: 'My own tasks', subtitle: 'Plan your day and keep track of to-dos' },
];

/** Step 2: what the user wants Shelf for. Drives starter lists and suggested next steps. */
export const UseCasesStep: React.FC = () => {
  const theme = useTheme();
  const { state, dispatch } = useOnboarding();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <StepHeading title="What do you want to use Shelf for?" subtitle="Pick any. You can add the rest later." />
      {OPTIONS.map((o) => (
        <OptionCard
          key={o.useCase}
          icon={o.icon}
          title={o.title}
          subtitle={o.useCase === 'training' && state.coachName ? `With ${state.coachName}` : o.subtitle}
          selected={state.useCases.includes(o.useCase)}
          onPress={() => dispatch({ type: 'toggleUseCase', useCase: o.useCase })}
        />
      ))}
    </View>
  );
};
