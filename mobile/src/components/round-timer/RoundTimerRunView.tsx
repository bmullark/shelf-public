import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Pause, Play, SkipForward, Square, RotateCcw } from 'lucide-react-native';
import { formatTimerClock, roundTimerTotalSeconds, type RoundTimerConfig } from '@indy-kitty/shared';
import { BigTimerDisplay, TimerButton } from '../workout/timer';
import type { useRoundTimer } from '../../hooks/useRoundTimer';

interface RoundTimerRunViewProps {
  config: RoundTimerConfig;
  timer: ReturnType<typeof useRoundTimer>;
  onStop: () => void;
}

export const RoundTimerRunView: React.FC<RoundTimerRunViewProps> = ({ config, timer, onStop }) => {
  const theme = useTheme();
  const { snapshot, status, elapsedMs } = timer;
  const roundOf = config.rounds === null ? `ROUND ${snapshot.round}` : `ROUND ${snapshot.round} / ${config.rounds}`;

  const phase = {
    countIn: { title: 'GET READY', color: theme.roles.warning },
    work: { title: roundOf, color: theme.colors.accent.successTo },
    rest: { title: `REST · ${config.rounds !== null && snapshot.round >= config.rounds ? 'last round next' : `round ${snapshot.round + 1} next`}`, color: theme.colors.accent.info },
    done: { title: 'TIME!', color: theme.roles.accentText },
  }[snapshot.phase];

  const total = roundTimerTotalSeconds(config);
  const footer = total === null
    ? `Elapsed ${formatTimerClock(elapsedMs / 1000)}`
    : `Remaining ${formatTimerClock(total - elapsedMs / 1000)}`;
  const iconOn = theme.roles.textOnAccent;
  const icon = theme.roles.text;

  return (
    <View style={{ flex: 1, justifyContent: 'space-between' }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: theme.spacing.lg }}>
        <BigTimerDisplay
          snapshot={snapshot}
          title={phase.title}
          color={phase.color}
          caption={status === 'paused' ? 'Paused' : snapshot.phase === 'done' ? `${config.rounds} rounds done` : undefined}
        />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted, fontVariant: ['tabular-nums'] }}>{footer}</Text>
      </View>

      {status === 'done' ? (
        <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
          <TimerButton label="Setup" onPress={onStop} />
          <TimerButton label="Again" variant="primary" onPress={timer.start} icon={<RotateCcw size={22} color={iconOn} />} />
        </View>
      ) : (
        <View style={{ gap: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            {status === 'paused' ? (
              <TimerButton label="Resume" variant="primary" onPress={timer.resume} icon={<Play size={22} color={iconOn} fill={iconOn} />} />
            ) : (
              <TimerButton label="Pause" variant="primary" onPress={timer.pause} icon={<Pause size={22} color={iconOn} />} />
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
            <TimerButton label="Stop" onPress={onStop} icon={<Square size={20} color={icon} />} />
            <TimerButton
              label={snapshot.phase === 'work' ? 'End round' : snapshot.phase === 'rest' ? 'Skip rest' : 'Skip'}
              onPress={timer.skipPhase}
              icon={<SkipForward size={20} color={icon} />}
            />
          </View>
        </View>
      )}
    </View>
  );
};
