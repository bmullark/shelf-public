import React, { useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft, Play } from 'lucide-react-native';
import { useRoundTimerConfig } from '../hooks/useRoundTimerConfig';
import { useRoundTimer } from '../hooks/useRoundTimer';
import { RoundTimerSetup } from '../components/round-timer/RoundTimerSetup';
import { RoundTimerRunView } from '../components/round-timer/RoundTimerRunView';
import { TimerButton } from '../components/workout/timer';

/**
 * Interval/round timer for BJJ, boxing, circuits. Keeps time from the wall
 * clock and rings over other audio, so the user can switch apps (e.g. to change
 * music) without disturbing it.
 */
export const RoundTimerScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [config, setConfig] = useRoundTimerConfig();
  const timer = useRoundTimer(config);
  const active = timer.status !== 'idle';

  const isTiming = timer.status === 'running' || timer.status === 'paused';

  const confirmStop = (then: () => void) => {
    if (!isTiming) return then();
    showDialog('Stop timer?', 'The current session will end.', [
      { text: 'Keep going', style: 'cancel' },
      { text: 'Stop', style: 'destructive', onPress: then },
    ]);
  };

  // Hardware back / programmatic pops get the same confirmation as the header button.
  useEffect(() => {
    if (!isTiming) return;
    return navigation.addListener('beforeRemove', (e) => {
      e.preventDefault();
      confirmStop(() => navigation.dispatch(e.data.action));
    });
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg, paddingTop: insets.top, paddingBottom: insets.bottom + theme.spacing.lg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.md, paddingVertical: theme.spacing.sm }}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} accessibilityLabel="Back">
          <ChevronLeft size={28} color={theme.roles.text} />
        </Pressable>
        <Text style={{ flex: 1, textAlign: 'center', marginRight: 28, fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          Round Timer
        </Text>
      </View>

      {active ? (
        <View style={{ flex: 1, paddingHorizontal: theme.spacing.lg }}>
          <RoundTimerRunView config={config} timer={timer} onStop={() => confirmStop(timer.reset)} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={{ padding: theme.spacing.lg }}>
            <RoundTimerSetup config={config} onChange={setConfig} />
          </ScrollView>
          <View style={{ flexDirection: 'row', paddingHorizontal: theme.spacing.lg }}>
            <TimerButton label="Start" variant="primary" onPress={timer.start} icon={<Play size={22} color={theme.roles.textOnAccent} fill={theme.roles.textOnAccent} />} />
          </View>
        </>
      )}
    </View>
  );
};
