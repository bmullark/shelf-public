import React from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, ScreenHeader, SectionHeader, showDialog } from '@indy-kitty/ui-primitives';
import { canEditProgramme } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { TextField, DescriptionField } from '../components/form';
import { EditableSessionRow } from '../components/workout/programme/EditableSessionRow';
import { useProgrammeEditor } from '../components/workout/programme/useProgrammeEditor';
import { useAppSelector } from '../store/hooks';
import { isAssignedToMe } from '../utils/trainingProgramme';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'ProgrammeEdit'>;

/** Edit a workout programme: name, description, and its sessions' order, removal and exercises. */
export const ProgrammeEditScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { phaseId } = useRoute<RouteProp<RootStackParamList, 'ProgrammeEdit'>>().params;
  const userId = useAppSelector((state) => state.auth?.user?._id);
  const editor = useProgrammeEditor(phaseId);
  const { list, sessions, draft, dispatch } = editor;

  const leave = () => {
    if (!editor.dirty) return navigation.goBack();
    showDialog('Discard changes?', 'Your edits to this programme haven’t been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
    ]);
  };

  const save = async () => {
    try {
      await editor.save();
      navigation.goBack();
    } catch {
      showDialog('Couldn’t save', 'Your changes weren’t saved. Please try again.');
    }
  };

  if (editor.isLoading || !list) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.roles.bg }}>
        {editor.error ? (
          <Text style={{ color: theme.roles.danger }}>Failed to load programme</Text>
        ) : (
          <ActivityIndicator size="large" color={theme.roles.accentText} />
        )}
      </View>
    );
  }

  const canEdit = canEditProgramme(list, userId);
  const visible = sessions.map((s) => s._id);
  const keptIds = visible.filter((id) => !draft.removed.includes(id));

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader
        title="Edit programme"
        topInset={insets.top}
        onBack={leave}
        right={
          canEdit ? (
            <Button size="small" onPress={save} loading={editor.saving} disabled={!editor.dirty || !draft.name.trim()}>
              Save
            </Button>
          ) : null
        }
      />
      {!canEdit ? (
        <Text style={{ padding: theme.spacing.lg, color: theme.roles.textMuted }}>
          Your coach has locked this programme, so it can’t be changed.
        </Text>
      ) : (
        <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md, paddingBottom: insets.bottom + theme.spacing.xl }}>
          {isAssignedToMe(list, userId) && (
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              This is your copy of your coach’s programme. Changes you make here don’t change their original.
            </Text>
          )}
          <TextField label="Name" value={draft.name} onChangeText={(value) => dispatch({ type: 'setName', value })} />
          <DescriptionField value={draft.description} onChange={(value) => dispatch({ type: 'setDescription', value })} />

          <SectionHeader title="Sessions" style={{ marginTop: theme.spacing.md }} />
          {sessions.length === 0 && (
            <Text style={{ color: theme.roles.textMuted }}>No sessions yet.</Text>
          )}
          {sessions.map((session) => {
            const removed = draft.removed.includes(session._id);
            const position = keptIds.indexOf(session._id);
            return (
              <EditableSessionRow
                key={session._id}
                session={session}
                number={position + 1}
                isFirst={visible.indexOf(session._id) === 0}
                isLast={visible.indexOf(session._id) === visible.length - 1}
                removed={removed}
                onMove={(by) => dispatch({ type: 'move', id: session._id, by, visible })}
                onEdit={() => navigation.navigate('WorkoutBuilder', { workoutDayId: session._id })}
                onRemove={() => dispatch({ type: 'remove', id: session._id })}
                onUndoRemove={() => dispatch({ type: 'undoRemove', id: session._id })}
              />
            );
          })}
          {draft.removed.length > 0 && (
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              Removed sessions go when you save. Workouts you’ve already done stay in your history.
            </Text>
          )}
          <Button variant="soft" onPress={() => navigation.navigate('WorkoutBuilder', { programmeListId: phaseId })}>
            + Add session
          </Button>
        </ScrollView>
      )}
    </View>
  );
};
