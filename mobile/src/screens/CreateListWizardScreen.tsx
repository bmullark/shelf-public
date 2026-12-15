import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { WorkoutBuilderForm, WorkoutSetupChoice } from '../components/workout/builder';
import { WeeklyWizardStepper } from '../components/weekly-plan/WeeklyWizardStepper';
import { WeeklyWizardNav } from '../components/weekly-plan/WeeklyWizardNav';
import { FormHeader } from '../components/form';
import { ListFormProvider, useListForm } from '../components/list-form/ListFormContext';
import { ListDetailsStep } from '../components/list-form/ListDetailsStep';
import { ListItemsStep } from '../components/list-form/ListItemsStep';
import { ListShareStep } from '../components/list-form/ListShareStep';

const ListFormBody: React.FC = () => {
  const theme = useTheme();
  const form = useListForm();
  const stepIndex = form.steps.findIndex((s) => s.key === form.step);
  // Editing an event is one step: people and lists are managed on the event itself.
  const isEventEdit = form.isEditing && form.type === 'event';
  const isLast = stepIndex === form.steps.length - 1 || isEventEdit;
  // Page 1 has no title (the type chips and fields say what it is); later pages name the list.
  const headerTitle = isEventEdit ? 'Edit event' : stepIndex > 0 ? form.name.trim() : form.isEditing ? 'Edit list' : undefined;

  // Workout lists: choose single session vs programme, then the shared builder.
  if (form.workoutSetup === 'choose') {
    return (
      <WorkoutSetupChoice
        name={form.name.trim()}
        onChoose={(setup) => (setup === 'session' ? form.setWorkoutSetup('session') : form.createProgramme())}
        onBack={() => form.setWorkoutSetup(null)}
      />
    );
  }
  if (form.workoutSetup === 'session') {
    return (
      <WorkoutBuilderForm
        title={form.name.trim() || 'Build session'}
        submitLabel="Create session"
        initial={{ name: form.name }}
        showProgrammePicker
        onSubmit={form.createWorkout}
        onBack={() => form.setWorkoutSetup('choose')}
      />
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.roles.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FormHeader
        title={headerTitle}
        backLabel={stepIndex > 0 ? 'Back' : 'Cancel'}
        onBack={stepIndex > 0 ? () => form.dispatch({ type: 'back' }) : form.close}
      >
        {!isEventEdit && <WeeklyWizardStepper labels={form.steps.map((s) => s.label)} activeIndex={stepIndex} />}
      </FormHeader>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }} keyboardShouldPersistTaps="handled">
        {form.step === 'details' && <ListDetailsStep />}
        {form.step === 'items' && <ListItemsStep />}
        {form.step === 'share' && <ListShareStep />}
      </ScrollView>

      <WeeklyWizardNav
        isFirst={stepIndex === 0}
        isLast={isLast}
        onBack={() => form.dispatch({ type: 'back' })}
        onNext={isLast ? form.save : form.next}
        disabled={!form.name.trim() || form.isSaving}
        loading={form.isSaving}
        nextLabel={isLast ? (form.isEditing ? 'Save changes' : 'Create list') : 'Next'}
      />
    </KeyboardAvoidingView>
  );
};

/** Create or edit a list: type, name and description, then that type's wizard (Event → the event
 *  form, Workout → session or programme), or for the rest Items → When & who. Draft state lives in
 *  {@link ListFormProvider}. */
export const CreateListWizardScreen: React.FC = () => (
  <ListFormProvider>
    <ListFormBody />
  </ListFormProvider>
);
