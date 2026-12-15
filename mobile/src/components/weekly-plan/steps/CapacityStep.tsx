import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Input } from '@indy-kitty/ui-primitives';
import {
  useSetWeeklyCapacityMutation,
  type WeeklyCapacity,
  type CapacityEnergy,
  type CapacityFocus,
  type CapacitySundayMode,
} from '@indy-kitty/shared';
import { Chip } from '@indy-kitty/ui-primitives';

interface CapacityStepProps {
  capacity: WeeklyCapacity;
  /** Week start (Monday, YYYY-MM-DD). */
  date: string;
}

const ENERGY: { label: string; value: CapacityEnergy }[] = [
  { label: 'Low', value: 'low' },
  { label: 'Medium', value: 'medium' },
  { label: 'High', value: 'high' },
];

const FOCUS: { label: string; value: CapacityFocus }[] = [
  { label: 'Rest', value: 'rest' },
  { label: 'Socialise', value: 'social' },
  { label: 'Save money', value: 'save_money' },
  { label: 'Cook more', value: 'cook_more' },
  { label: 'A hobby', value: 'hobby' },
  { label: 'A project', value: 'project' },
];

const SUNDAY: { label: string; value: CapacitySundayMode }[] = [
  { label: 'Prep for the week', value: 'prep' },
  { label: 'Rest', value: 'rest' },
  { label: 'See people', value: 'social' },
];

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize.base,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.text,
          marginBottom: hint ? 2 : theme.spacing.sm,
        }}
      >
        {title}
      </Text>
      {hint && (
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.sm }}>
          {hint}
        </Text>
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs }}>{children}</View>
    </View>
  );
};

/** Step 1: lightweight capture of the week's energy, context and focus. */
export const CapacityStep: React.FC<CapacityStepProps> = ({ capacity, date }) => {
  const theme = useTheme();
  const [setCapacity] = useSetWeeklyCapacityMutation();
  const [local, setLocal] = useState<WeeklyCapacity>(capacity ?? {});

  // Re-seed when the week (and thus its saved capacity) changes.
  useEffect(() => {
    setLocal(capacity ?? {});
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (next: WeeklyCapacity) => {
    setLocal(next);
    setCapacity({ capacity: next, date }).unwrap().catch(() => {});
  };

  const toggleFocus = (value: CapacityFocus) => {
    const current = local.focus ?? [];
    const next = current.includes(value) ? current.filter((f) => f !== value) : [...current, value];
    persist({ ...local, focus: next });
  };

  return (
    <View>
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          color: theme.roles.textMuted,
          marginBottom: theme.spacing.lg,
        }}
      >
        {"How's this week shaping up? A quick gut-check so your plan matches your capacity."}
      </Text>

      <Section title="Energy / capacity">
        {ENERGY.map((o) => (
          <Chip
            key={o.value}
            label={o.label}
            selected={local.energy === o.value}
            onPress={() => persist({ ...local, energy: local.energy === o.value ? undefined : o.value })}
          />
        ))}
      </Section>

      <Section title="Away this week?" hint="Travelling or off-grid, so keep the plan light.">
        <Chip
          label="Around as usual"
          selected={!local.away}
          onPress={() => persist({ ...local, away: false })}
        />
        <Chip
          label="I'm away"
          selected={Boolean(local.away)}
          onPress={() => persist({ ...local, away: true })}
        />
      </Section>

      <Section title="What do you want to lean into?" hint="Pick any that fit this week.">
        {FOCUS.map((o) => (
          <Chip
            key={o.value}
            label={o.label}
            selected={(local.focus ?? []).includes(o.value)}
            onPress={() => toggleFocus(o.value)}
          />
        ))}
      </Section>

      <Section title="Use Sunday to…" hint="Set yourself up for the week, or genuinely rest.">
        {SUNDAY.map((o) => (
          <Chip
            key={o.value}
            label={o.label}
            selected={local.sundayMode === o.value}
            onPress={() => persist({ ...local, sundayMode: local.sundayMode === o.value ? undefined : o.value })}
          />
        ))}
      </Section>

      <Input
        label="Anything else on your mind?"
        placeholder="Notes for the week…"
        value={local.notes ?? ''}
        onChangeText={(t) => setLocal({ ...local, notes: t })}
        onBlur={() => persist(local)}
        multiline
      />
    </View>
  );
};
