import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { resolveLoggedExercise } from '../utils/workoutLogging';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { useGetExerciseDetailsQuery, getPreferredWeightUnit } from '@indy-kitty/shared';
import type { SupersetProgress, Task, User, WorkoutSetInput } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { VideoPlayer } from './VideoPlayer';
import { SupersetBanner } from './workout/SupersetBanner';
import { SwapNotice } from './workout/superset/SwapNotice';
import { useSupersetSetLogging } from './workout/superset/useSupersetSetLogging';
import {
  RestControl,
  SetInputRow,
  ExerciseHeader,
  PreviousPerformance,
  ExerciseInfoModal,
  WorkoutNavBar,
  type SetField,
} from './workout';

type SetInputState = WorkoutSetInput;
export type SupersetSavedState = SupersetProgress;

interface SupersetPlayerProps {
  exercises: Task[];
  groupLabel: string;
  sessionId: string;
  user: User | null;
  isFirstBlock: boolean;
  isLastBlock: boolean;
  savedState?: SupersetSavedState;
  /** Session-only swaps keyed by the programmed exercise's `_id`. */
  substitutions: Record<string, Task>;
  onStateChange?: (state: SupersetSavedState) => void;
  onRequestSwap: (exercise: Task) => void;
  onRevertSwap: (exercise: Task) => void;
  onComplete: () => void;
  onBack: () => void;
}

const exerciseMeta = (exercise: Task) => {
  const m = exercise?.metadata?.workout || {};
  const repsStr = String(m.reps ?? '');
  return {
    sets: Number(m.sets) || 3,
    reps: repsStr || '10',
    tempo: m.tempo as string | undefined,
    rpe: m.rpe as string | undefined,
    restSeconds: Number(m.restSeconds) || Number(m.rest) || 60,
    exerciseId: m.exerciseId as string | undefined,
    videoUrl: m.videoUrl as string | undefined,
  };
};

export const SupersetPlayer: React.FC<SupersetPlayerProps> = ({
  exercises,
  groupLabel,
  sessionId,
  user,
  isFirstBlock,
  isLastBlock,
  savedState,
  substitutions,
  onStateChange,
  onRequestSwap,
  onRevertSwap,
  onComplete,
  onBack,
}) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { loggedRef, logIdRef, persistSet } = useSupersetSetLogging({ sessionId, user, substitutions, savedState });

  const rounds = useMemo(
    () => Math.max(1, ...exercises.map((e) => exerciseMeta(e).sets)),
    [exercises],
  );

  const [round, setRound] = useState(savedState?.round ?? 0);
  const [pos, setPos] = useState(savedState?.pos ?? 0);
  const [inputs, setInputs] = useState<Record<string, SetInputState>>(savedState?.inputs ?? {});
  const [showVideo, setShowVideo] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [isAdvancing, setIsAdvancing] = useState(false);

  const isAdvancingRef = useRef(false);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  useEffect(() => {
    onStateChangeRef.current?.({
      inputs,
      round,
      pos,
      logged: loggedRef.current,
      logIds: logIdRef.current,
    });
  }, [inputs, round, pos, loggedRef, logIdRef]);

  const currentExercise = exercises[pos];
  const meta = exerciseMeta(currentExercise);
  const currentSub = substitutions[currentExercise._id];
  const displayExercise = resolveLoggedExercise(currentExercise, currentSub);
  const displayVideoUrl = currentSub ? undefined : meta.videoUrl;
  const inputKey = `${pos}:${round}`;
  const current = inputs[inputKey] || { weight: '', reps: '', rpe: '' };

  const isLastExerciseInRound = pos === exercises.length - 1;
  const isLastStep = round === rounds - 1 && isLastExerciseInRound;
  const nextRestLabel = isLastExerciseInRound
    ? 'next round'
    : exerciseMeta(exercises[pos + 1]).exerciseId || 'next';

  const { data: exerciseDetails } = useGetExerciseDetailsQuery(currentExercise?._id || '', {
    skip: !currentExercise?._id,
  });

  const setInput = (field: SetField, value: string) => {
    setInputs((prev) => ({
      ...prev,
      [inputKey]: { ...(prev[inputKey] || { weight: '', reps: '', rpe: '' }), [field]: value },
    }));
  };

  const persistCurrentSet = async () => {
    const saved = await persistSet(currentExercise, round + 1, current);
    if (!saved) return;
    onStateChangeRef.current?.({ inputs, round, pos, logged: loggedRef.current, logIds: logIdRef.current });
  };

  const goNext = async () => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;
    setIsAdvancing(true);

    try {
      await persistCurrentSet();

      if (isLastStep) {
        onComplete();
        return;
      }

      if (isLastExerciseInRound) {
        setRound((r) => r + 1);
        setPos(0);
      } else {
        setPos((p) => p + 1);
      }
    } finally {
      isAdvancingRef.current = false;
      setIsAdvancing(false);
    }
  };

  const goPrev = () => {
    if (round === 0 && pos === 0) {
      if (!isFirstBlock) onBack();
      return;
    }
    if (pos === 0) {
      setRound((r) => r - 1);
      setPos(exercises.length - 1);
    } else {
      setPos((p) => p - 1);
    }
  };

  return (
    <>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: 140 }}>
        <SupersetBanner
          groupLabel={groupLabel}
          round={round}
          rounds={rounds}
          labels={exercises.map((ex) => substitutions[ex._id]?.title || exerciseMeta(ex).exerciseId || ex.title)}
          activeIndex={pos}
        />

        <ExerciseHeader
          title={displayExercise.title}
          hasVideo={!!displayVideoUrl}
          showVideo={showVideo}
          onToggleVideo={() => setShowVideo((v) => !v)}
          onHistory={() =>
            navigation.navigate('ExerciseHistory', { exerciseId: currentExercise._id, exerciseName: currentExercise.title })
          }
          onInfo={() => setShowInfo(true)}
          onSwap={() => onRequestSwap(currentExercise)}
          isSwapped={!!currentSub}
        />

        {currentSub && <SwapNotice originalTitle={currentExercise.title} onRevert={() => onRevertSwap(currentExercise)} />}

        {showVideo && displayVideoUrl && (
          <View style={{ marginBottom: theme.spacing.lg }}>
            <VideoPlayer url={displayVideoUrl} />
          </View>
        )}

        <PreviousPerformance
          logs={exerciseDetails?.recentLogs}
          sessionId={sessionId}
          user={user}
          currentSet={round + 1}
          thisSession={(loggedRef.current[currentExercise._id] ?? []).filter((s) => s.setNumber !== round + 1)}
        />

        <SetInputRow
          setNumber={round + 1}
          weight={current.weight}
          reps={current.reps}
          rpe={current.rpe}
          weightUnit={getPreferredWeightUnit(user)}
          repsPlaceholder={meta.reps}
          onChange={setInput}
        />

        <RestControl key={inputKey} restSeconds={meta.restSeconds} nextLabel={nextRestLabel} />
      </ScrollView>

      <WorkoutNavBar
        onPrev={goPrev}
        onNext={goNext}
        prevDisabled={isFirstBlock && round === 0 && pos === 0}
        nextLabel={isLastStep ? (isLastBlock ? 'Complete Workout' : 'Next Exercise') : 'Next'}
        showNextChevron={!isLastStep}
        nextLoading={isAdvancing}
        nextDisabled={isAdvancing}
      />

      <ExerciseInfoModal
        visible={showInfo}
        onClose={() => setShowInfo(false)}
        title={displayExercise.title}
        description={displayExercise.description}
        sets={rounds}
        reps={meta.reps}
        tempo={meta.tempo}
        restSeconds={meta.restSeconds}
        rpe={meta.rpe}
        hasVideo={!!displayVideoUrl}
        onWatchVideo={() => {
          setShowInfo(false);
          setShowVideo(true);
        }}
      />
    </>
  );
};
