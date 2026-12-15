import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronRight, Dumbbell, CalendarDays } from 'lucide-react-native';
import { FormHeader } from '../../form';

export type WorkoutSetup = 'session' | 'programme';

interface WorkoutSetupChoiceProps {
  /** Programme/session name entered on the previous step: the header title. */
  name?: string;
  onChoose: (setup: WorkoutSetup) => void;
  onBack: () => void;
}

interface Option {
  setup: WorkoutSetup;
  title: string;
  blurb: string;
  icon: React.ReactNode;
}

/**
 * First step of the workout create flow: is the user building a single session
 * or a multi-session programme? This is the "session vs programme" decision the
 * builder previously left implicit (which made a one-session build look like a
 * whole programme). Composed by `CreateListWizardScreen`.
 */
export const WorkoutSetupChoice: React.FC<WorkoutSetupChoiceProps> = ({ name, onChoose, onBack }) => {
  const theme = useTheme();

  const options: Option[] = [
    {
      setup: 'session',
      title: 'A single session',
      blurb: 'One workout — warmup, main and cooldown exercises. Save it on its own or add it to a programme.',
      icon: <Dumbbell size={24} color={theme.roles.accentText} />,
    },
    {
      setup: 'programme',
      title: 'A programme',
      blurb: 'A collection of sessions (e.g. push / pull / legs). Build it up one session at a time.',
      icon: <CalendarDays size={24} color={theme.roles.accentText} />,
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <FormHeader title={name?.trim() || 'New workout'} subtitle="What are you building?" onBack={onBack} />

      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        {options.map((option) => (
          <Pressable
            key={option.setup}
            onPress={() => onChoose(option.setup)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              backgroundColor: theme.roles.bg,
              borderRadius: theme.borderRadius.lg,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.borderStrong,
              padding: theme.spacing.lg,
              ...theme.shadows.sm,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: theme.borderRadius.full,
                backgroundColor: theme.roles.accentSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {option.icon}
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.lg,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                  marginBottom: 2,
                }}
              >
                {option.title}
              </Text>
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                {option.blurb}
              </Text>
            </View>
            <ChevronRight size={20} color={theme.roles.textMuted} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
};
