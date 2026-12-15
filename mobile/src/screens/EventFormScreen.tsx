import React from 'react';
import { ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import type { EventKind } from '@indy-kitty/shared';
import { EventFormProvider, useEventForm } from '../components/event-form/EventFormContext';
import { EventKindPills } from '../components/event-form/EventKindPills';
import { EventBasicsFields } from '../components/event-form/EventBasicsFields';
import { FormFooter, FormHeader } from '../components/form';

const SUBTITLES: Record<EventKind, string> = {
  once: 'A dinner, a trip, a match: one date, with people and lists',
  recurring: 'A lesson, appointment or focus block that repeats',
  deadline: 'A hand-in, a bill, a booking: something due by a date',
};

const subtitleFor = (kind: EventKind, occurrenceDate?: string) => {
  if (occurrenceDate) {
    const day = new Date(`${occurrenceDate}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    return `From ${day}. Change the time for just this one or all.`;
  }
  return SUBTITLES[kind];
};

const EventFormBody: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const { kind, isEdit, occurrence, isSaving, submit, fromWizard, title } = useEventForm();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.roles.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FormHeader
        title={isEdit ? 'Edit event' : fromWizard ? title.trim() || 'New event' : 'New event'}
        subtitle={subtitleFor(kind, occurrence?.date)}
        backLabel={isEdit || fromWizard ? 'Back' : 'Cancel'}
        onBack={() => navigation.goBack()}
      />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg }} keyboardShouldPersistTaps="handled">
        <EventKindPills />
        <EventBasicsFields />
      </ScrollView>
      <FormFooter label={isEdit ? 'Save changes' : kind === 'deadline' ? 'Create deadline' : 'Create event'} onPress={submit} loading={isSaving} />
    </KeyboardAvoidingView>
  );
};

/** Create an event (one-off, recurring or a deadline) or edit a recurring one. Opened from Home's +,
 *  a calendar day (date pre-filled), or a list's page. Draft state lives in {@link EventFormProvider}. */
export const EventFormScreen: React.FC = () => (
  <EventFormProvider>
    <EventFormBody />
  </EventFormProvider>
);
