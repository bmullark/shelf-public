import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip, SectionHeader } from '@indy-kitty/ui-primitives';
import {
  CIRCLE_RECEIVE_OPTIONS,
  DEFAULT_QUIET_HOURS,
  QUIET_HOUR_PRESETS,
  useUpdateCirclePreferencesMutation,
  type CirclePreferences,
} from '@indy-kitty/shared';
import { CircleSwitchRow } from './CircleSwitchRow';

/** What the circle may send me, and when pushes stay quiet. */
export const CirclePreferencesSection: React.FC<{ preferences: CirclePreferences }> = ({ preferences }) => {
  const theme = useTheme();
  const [update] = useUpdateCirclePreferencesMutation();
  const quiet = preferences.quietHours ?? DEFAULT_QUIET_HOURS;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <SectionHeader title="What I receive" />
      {CIRCLE_RECEIVE_OPTIONS.map(({ key, label }) => (
        <CircleSwitchRow key={key} label={label} value={preferences.receive?.[key] !== false} onChange={(value) => update({ receive: { [key]: value } })} />
      ))}
      <CircleSwitchRow
        label="Sunday recap"
        hint="A private note of the week’s cheers, just for you"
        value={preferences.weeklyRecap !== false}
        onChange={(weeklyRecap) => update({ weeklyRecap })}
      />
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginTop: theme.spacing.md, marginBottom: theme.spacing.sm }}>
        Quiet hours: no pushes, it waits in the app
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {QUIET_HOUR_PRESETS.map((p) => (
          <Chip
            key={p.label}
            label={p.label}
            selected={quiet.start === p.start && quiet.end === p.end}
            onPress={() => update({ quietHours: { start: p.start, end: p.end } })}
          />
        ))}
      </View>
    </View>
  );
};
