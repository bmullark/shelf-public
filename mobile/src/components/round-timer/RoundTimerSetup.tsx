import React from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import {
  formatTimerClock,
  ROUND_TIMER_LIMITS,
  ROUND_TIMER_PRESETS,
  roundTimerTotalSeconds,
  type RoundTimerConfig,
} from '@indy-kitty/shared';
import { Stepper } from './Stepper';
import { stepDuration } from './roundTimerSteps';

interface RoundTimerSetupProps {
  config: RoundTimerConfig;
  onChange: (config: RoundTimerConfig) => void;
}

const sameConfig = (a: RoundTimerConfig, b: RoundTimerConfig) =>
  (Object.keys(a) as (keyof RoundTimerConfig)[]).every((k) => a[k] === b[k]);

export const RoundTimerSetup: React.FC<RoundTimerSetupProps> = ({ config, onChange }) => {
  const theme = useTheme();
  const set = (patch: Partial<RoundTimerConfig>) => onChange({ ...config, ...patch });
  const untilStopped = config.rounds === null;
  const total = roundTimerTotalSeconds(config);

  const durationRow = (label: string, key: 'roundSeconds' | 'restSeconds' | 'countInSeconds' | 'warningSeconds', min: number, max: number, offLabel?: string) => (
    <Stepper
      label={label}
      value={config[key] === 0 && offLabel ? offLabel : formatTimerClock(config[key])}
      onDecrement={() => set({ [key]: stepDuration(config[key], -1, min, max) })}
      onIncrement={() => set({ [key]: stepDuration(config[key], 1, min, max) })}
      decrementDisabled={config[key] <= min}
      incrementDisabled={config[key] >= max}
    />
  );

  return (
    <View style={{ gap: theme.spacing.lg }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {ROUND_TIMER_PRESETS.map((preset) => {
          const active = sameConfig(preset.config, config);
          return (
            <Pressable
              key={preset.key}
              onPress={() => onChange(preset.config)}
              style={{
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.borderRadius.full,
                borderWidth: theme.shape.borderWidth,
                borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
                backgroundColor: active ? theme.roles.accent : theme.roles.bg,
              }}
            >
              <Text style={{ fontFamily: theme.typography.fontFamily.semibold, color: active ? theme.roles.textOnAccent : theme.roles.text }}>
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ backgroundColor: theme.roles.bg, borderRadius: theme.borderRadius.lg, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm }}>
        <Stepper
          label="Rounds"
          value={untilStopped ? '∞' : String(config.rounds)}
          onDecrement={() => set({ rounds: Math.max(1, (config.rounds ?? 2) - 1) })}
          onIncrement={() => set({ rounds: Math.min(ROUND_TIMER_LIMITS.maxRounds, (config.rounds ?? 0) + 1) })}
          decrementDisabled={untilStopped || config.rounds === 1}
          incrementDisabled={untilStopped || config.rounds === ROUND_TIMER_LIMITS.maxRounds}
          accessory={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.xs }}>
              <Switch
                value={untilStopped}
                onValueChange={(on) => set({ rounds: on ? null : 5 })}
                trackColor={{ true: theme.roles.accent, false: theme.roles.surfaceHover }}
              />
              <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Until stopped</Text>
            </View>
          }
        />
        {durationRow('Round', 'roundSeconds', 5, ROUND_TIMER_LIMITS.maxRoundSeconds)}
        {durationRow('Rest', 'restSeconds', 0, ROUND_TIMER_LIMITS.maxRestSeconds, 'None')}
        {durationRow('Count-in', 'countInSeconds', 0, ROUND_TIMER_LIMITS.maxCountInSeconds, 'Off')}
        {durationRow('Warning before end', 'warningSeconds', 0, Math.max(0, config.roundSeconds - 1), 'Off')}
      </View>

      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, textAlign: 'center' }}>
        {total === null ? 'Runs until you stop it' : `Total ${formatTimerClock(total)}`}
      </Text>
    </View>
  );
};
