import React from 'react';
import { View } from 'react-native';
import { BellOff, Moon, Sun } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import type { PlanReminderChoice } from '@indy-kitty/shared';
import { StepHeading } from './StepHeading';
import { OptionCard } from './OptionCard';
import { useOnboarding } from './OnboardingContext';

const OPTIONS: Array<{ value: PlanReminderChoice; icon: typeof Sun; title: string; subtitle: string }> = [
  { value: 'morning', icon: Sun, title: 'Morning (7 AM)', subtitle: 'Plan today when you wake up' },
  { value: 'evening', icon: Moon, title: 'Evening (8 PM)', subtitle: 'Plan tomorrow the night before' },
  { value: 'off', icon: BellOff, title: 'No reminder', subtitle: 'Change this any time in Settings' },
];

/** Step 3: when to be reminded to plan the day. */
export const RemindersStep: React.FC = () => {
  const theme = useTheme();
  const { state, dispatch } = useOnboarding();
  return (
    <View style={{ gap: theme.spacing.sm }}>
      <StepHeading
        title="When should we remind you to plan?"
        subtitle="A daily nudge to pick what you'll do. Shelf doesn't nag about each task."
      />
      {OPTIONS.map((o) => (
        <OptionCard
          key={o.value}
          role="radio"
          icon={o.icon}
          title={o.title}
          subtitle={o.subtitle}
          selected={state.reminder === o.value}
          onPress={() => dispatch({ type: 'setReminder', reminder: o.value })}
        />
      ))}
    </View>
  );
};
