import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { FormFooter, FormHeader } from '../components/form';
import { TaskBasicsStep } from '../components/task-form/TaskBasicsStep';
import { TaskDetailsStep } from '../components/task-form/TaskDetailsStep';
import { TaskPreviewStep } from '../components/task-form/TaskPreviewStep';
import { TaskFormProvider, useTaskForm } from '../components/task-form/TaskFormContext';
import { TaskPickerSheets } from '../components/task-form/sheets/TaskPickerSheets';
import { TaskWorkoutSheets } from '../components/task-form/sheets/TaskWorkoutSheets';
import { TaskItemsSheet } from '../components/task-form/sheets/TaskItemsSheet';
import { CreateListSheet } from '../components/task-form/sheets/CreateListSheet';

/** Footer actions for the current step. */
const TaskFormFooter: React.FC = () => {
  const { step, title, isEdit, isLoading, isUpdating, isSavingWorkout, patch, handleQuickJob, handleGoToPreview, handleSubmit } = useTaskForm();
  const hasTitle = title.trim().length > 0;

  if (step === 'basic-info') {
    return isEdit ? (
      <FormFooter label="Continue" onPress={() => patch({ step: 'details' })} disabled={!hasTitle} />
    ) : (
      <FormFooter
        label="Quick task"
        onPress={handleQuickJob}
        loading={isLoading}
        disabled={!hasTitle}
        secondary={{ label: 'More details', onPress: () => patch({ step: 'details' }), disabled: !hasTitle }}
      />
    );
  }
  if (step === 'details') {
    return <FormFooter label="Next: review" onPress={handleGoToPreview} secondary={{ label: 'Back', onPress: () => patch({ step: 'basic-info' }) }} />;
  }
  return (
    <FormFooter
      label={isEdit ? 'Save changes' : 'Create task'}
      onPress={handleSubmit}
      loading={isLoading || isUpdating || isSavingWorkout}
      secondary={{ label: 'Back', onPress: () => patch({ step: 'details' }), disabled: isLoading }}
    />
  );
};

/** The wizard UI. All form state and submit/edit logic live in
 *  {@link TaskFormProvider}; this component only renders and dispatches. */
const CreateTaskWizardBody: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation();
  const { step, isEdit, getStepTitle } = useTaskForm();

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: theme.roles.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <FormHeader title={getStepTitle()} backLabel={isEdit ? 'Back' : 'Cancel'} onBack={() => navigation.goBack()} />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }} keyboardShouldPersistTaps="handled">
        {step === 'basic-info' && <TaskBasicsStep />}
        {step === 'details' && <TaskDetailsStep />}
        {step === 'preview' && <TaskPreviewStep />}
      </ScrollView>

      <TaskFormFooter />

      <TaskPickerSheets />
      <TaskWorkoutSheets />
      <TaskItemsSheet />
      <CreateListSheet />
    </KeyboardAvoidingView>
  );
};

export const CreateTaskScreen: React.FC = () => (
  <TaskFormProvider>
    <CreateTaskWizardBody />
  </TaskFormProvider>
);
