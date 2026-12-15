import React from 'react';
import { View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { JS_DAY_SHORT, MONDAY_FIRST_DAYS, DURATION_OPTIONS, INTERVAL_OPTIONS, formatDuration } from '@indy-kitty/shared';
import { WeekdayPills } from '../events/WeekdayPills';
import { TimeField } from '../events/TimeField';
import { ChipGroup, DateField, FormField, FormSection } from '../form';
import { useEventForm } from './EventFormContext';

const DAY_OPTIONS = MONDAY_FIRST_DAYS.map((d) => ({ key: String(d), label: JS_DAY_SHORT[d] }));
const DURATION_CHIPS = DURATION_OPTIONS.map((m) => ({ value: m, label: formatDuration(m) }));

/** When it repeats: weekdays, start time, duration, interval and date range. */
export const EventScheduleFields: React.FC = () => {
  const theme = useTheme();
  const { daysOfWeek, startTime, durationMinutes, intervalWeeks, startDate, endDate, toggleDay, patch } = useEventForm();

  return (
    <FormSection title="Schedule">
      <FormField label="Repeats on" required>
        <WeekdayPills options={DAY_OPTIONS} selected={daysOfWeek.map(String)} onToggle={(key) => toggleDay(Number(key))} />
      </FormField>

      <TimeField label="Starts at" value={startTime} onChange={(v) => patch({ startTime: v })} />

      <ChipGroup label="Duration" options={DURATION_CHIPS} selected={durationMinutes} onSelect={(m) => patch({ durationMinutes: m })} />

      <ChipGroup label="How often" options={INTERVAL_OPTIONS} selected={intervalWeeks} onSelect={(v) => patch({ intervalWeeks: v })} />

      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <View style={{ flex: 1 }}>
          <DateField label="From" value={startDate} onChange={(v) => patch({ startDate: v ?? startDate })} />
        </View>
        <View style={{ flex: 1 }}>
          <DateField label="Until" value={endDate} placeholder="No end" clearable onChange={(v) => patch({ endDate: v })} />
        </View>
      </View>
    </FormSection>
  );
};
