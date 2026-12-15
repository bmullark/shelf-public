import React, { useEffect, useState } from 'react';
import { View, ScrollView, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  getPreferredWeightUnit,
  useGetExerciseDetailsQuery,
  useGetOrCreateExerciseLogMutation,
  type ExerciseLog,
  type WorkoutSetInput,
} from '@indy-kitty/shared';
import { useTheme } from '@indy-kitty/theme';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { useAppSelector } from '../../../store/hooks';
import { useSingleBlockLogging } from '../../../hooks/useSingleBlockLogging';
import { getExerciseMetadata } from '../../../utils/workoutBlocks';
import { substituteIdFor } from '../../../utils/workoutLogging';
import { VideoPlayer } from '../../VideoPlayer';
import { RestControl } from '../RestControl';
import { SetInputRow } from '../SetInputRow';
import { ExerciseHeader } from '../ExerciseHeader';
import { PreviousPerformance } from '../PreviousPerformance';
import { ExerciseInfoModal } from '../ExerciseInfoModal';
import { WorkoutNavBar } from '../WorkoutNavBar';
import { SkipWarningModal } from '../SkipWarningModal';
import { DurationExercisePanel } from '../DurationExercisePanel';
import { useWorkoutPlayer } from './WorkoutPlayerContext';

const NOTE_STYLE = { marginBottom: 12 } as const;

/** One exercise's set rows. Rows already logged (here or on the server) come pre-filled. */
export const SingleExercisePlayer: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAppSelector((s) => s.auth?.user);
  const { sessionId, state, dispatch, currentBlock, isLastBlock, advance, goBack, drain } = useWorkoutPlayer();
  const blockIndex = state.currentBlockIndex;
  const exercise = currentBlock.exercises[0];
  const substitute = state.substitutions[exercise._id];
  const display = substitute ? { ...exercise, title: substitute.title, description: substitute.description } : exercise;
  const videoUrl = substitute ? undefined : exercise.metadata?.workout?.videoUrl;
  const rows = state.allBlockSets[blockIndex] ?? [];
  const meta = getExerciseMetadata(exercise);

  const [log, setLog] = useState<ExerciseLog | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showSkipWarning, setShowSkipWarning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [getOrCreateLog] = useGetOrCreateExerciseLogMutation();
  const { logBlock } = useSingleBlockLogging({ sessionId, user, substitutions: state.substitutions, drain });
  const { data: details } = useGetExerciseDetailsQuery(exercise._id);

  useEffect(() => {
    setLog(null);
    setShowVideo(false);
    getOrCreateLog({ sessionId, exerciseId: exercise._id, substitutedExerciseId: substituteIdFor(state.substitutions, exercise._id) })
      .unwrap()
      .then((r) => setLog(r.log))
      .catch(() => {}); // offline: sets are queued and attach to the log on sync
    // Only when the exercise changes; swaps update the log themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, exercise._id, getOrCreateLog]);

  const updateRow = (row: number, patch: Partial<WorkoutSetInput>) => dispatch({ type: 'updateRow', block: blockIndex, row, patch });

  const handleNext = async () => {
    setIsSaving(true);
    try {
      const { hasSkippedSets } = await logBlock(exercise, rows, log);
      if (hasSkippedSets) setShowSkipWarning(true);
      else advance();
    } finally {
      setIsSaving(false);
    }
  };

  const note = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, ...NOTE_STYLE };

  return (
    <>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: 140 }}>
        {state.skippedBlocks.includes(blockIndex) && (
          <View
            style={{
              backgroundColor: theme.roles.bg,
              borderRadius: theme.borderRadius.sm,
              padding: theme.spacing.sm,
              marginBottom: theme.spacing.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.borderStrong,
            }}
          >
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              You skipped this exercise. Log it now or skip again.
            </Text>
          </View>
        )}

        <ExerciseHeader
          title={display.title}
          hasVideo={!!videoUrl}
          showVideo={showVideo}
          onToggleVideo={() => setShowVideo((v) => !v)}
          onHistory={() => navigation.navigate('ExerciseHistory', { exerciseId: exercise._id, exerciseName: exercise.title })}
          onInfo={() => setShowInfo(true)}
        />

        {substitute && <Text style={note}>Swapped from {exercise.title}</Text>}

        {showVideo && videoUrl && (
          <View style={{ marginBottom: theme.spacing.lg }}>
            <VideoPlayer url={videoUrl} />
          </View>
        )}

        <PreviousPerformance logs={details?.recentLogs} sessionId={sessionId} user={user} />

        {meta.duration ? (
          <DurationExercisePanel
            key={blockIndex}
            exerciseTitle={display.title}
            durationSeconds={meta.duration}
            sets={meta.sets}
            values={rows.map((s) => s.reps)}
            onChangeValue={(row, value) => updateRow(row, { reps: value })}
          />
        ) : (
          <View style={{ gap: theme.spacing.md }}>
            {rows.map((set, row) => (
              <SetInputRow
                key={row}
                setNumber={row + 1}
                weight={set.weight}
                reps={set.reps}
                rpe={set.rpe}
                weightUnit={getPreferredWeightUnit(user)}
                repsPlaceholder={meta.reps.toString()}
                onChange={(field, value) => updateRow(row, { [field]: value })}
              />
            ))}
          </View>
        )}

        <RestControl restSeconds={meta.restSeconds} />
      </ScrollView>

      <WorkoutNavBar
        onPrev={goBack}
        onNext={handleNext}
        prevDisabled={blockIndex === 0}
        nextLabel={isLastBlock ? 'Complete Workout' : 'Next'}
        showNextChevron={!isLastBlock}
        nextLoading={isSaving}
        nextDisabled={isSaving}
      />

      <ExerciseInfoModal
        visible={showInfo}
        onClose={() => setShowInfo(false)}
        title={display.title}
        description={display.description}
        sets={meta.sets}
        reps={meta.reps}
        duration={meta.duration}
        restSeconds={meta.restSeconds}
        hasVideo={!!videoUrl}
        onWatchVideo={() => {
          setShowInfo(false);
          setShowVideo(true);
        }}
      />

      <SkipWarningModal
        visible={showSkipWarning}
        onGoBack={() => setShowSkipWarning(false)}
        onContinue={() => {
          setShowSkipWarning(false);
          advance();
        }}
      />
    </>
  );
};
