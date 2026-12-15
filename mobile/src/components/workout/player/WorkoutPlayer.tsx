import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { convertWeightForStorage } from '@indy-kitty/shared';
import { useTheme } from '@indy-kitty/theme';
import { SkipForward, Repeat, RotateCcw, Plus, LogOut, AlarmClock, ChevronLeft } from 'lucide-react-native';
import type { RootStackParamList } from '../../../navigation/AppNavigator';
import { useAppSelector } from '../../../store/hooks';
import { useExerciseSubstitutions } from '../../../hooks/useExerciseSubstitutions';
import { localWorkoutSummary } from '../../../utils/workoutSummary';
import { ExercisePicker } from '../builder';
import { SupersetPlayer } from '../../SupersetPlayer';
import { WorkoutSummaryView } from '../WorkoutSummaryView';
import { WorkoutProgressHeader } from '../WorkoutProgressHeader';
import { WorkoutActionSheet, type WorkoutAction } from '../WorkoutActionSheet';
import { RestBar } from '../timer';
import { SingleExercisePlayer } from './SingleExercisePlayer';
import { useWorkoutPlayer } from './WorkoutPlayerContext';

/** The live session: progress header, the current block's player and the session menu. */
export const WorkoutPlayer: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const user = useAppSelector((s) => s.auth?.user);
  const player = useWorkoutPlayer();
  const { sessionId, state, dispatch, blocks, currentBlock, isLastBlock, advance, goBack, finished, abandonWorkout } = player;
  const { substitutions, exerciseTemplates, isCreatingExercise, swapPicker, addPicker, revert } = useExerciseSubstitutions();
  const [showMenu, setShowMenu] = useState(false);
  const index = state.currentBlockIndex;

  // Online: the server's record is the overview. Offline: show what this device logged.
  useEffect(() => {
    if (finished === 'synced') navigation.replace('WorkoutSessionDetail', { sessionId });
  }, [finished, navigation, sessionId]);

  if (finished) {
    if (finished === 'synced') return null;
    const summary = localWorkoutSummary({ blocks, ...state, toStorageWeight: (w) => convertWeightForStorage(w, user ?? null) });
    return <WorkoutSummaryView completedLogs={summary} user={user ?? null} pendingCount={player.pendingCount} isSyncing={player.isSyncing} />;
  }

  const isSuperset = currentBlock.kind === 'superset';
  const exercise = currentBlock.exercises[0];
  const substitute = substitutions[exercise._id];

  const actions: WorkoutAction[] = [
    ...(!isSuperset
      ? [
          {
            key: 'skip',
            label: 'Skip this exercise',
            icon: SkipForward,
            onPress: () => {
              dispatch({ type: 'skip', block: index });
              advance();
            },
          },
          {
            key: 'swap',
            label: substitute ? `Swap exercise (currently ${substitute.title})` : 'Swap exercise',
            icon: Repeat,
            onPress: () => swapPicker.open(exercise),
          },
          ...(substitute ? [{ key: 'revert', label: `Revert to ${exercise.title}`, icon: RotateCcw, onPress: () => revert(exercise) }] : []),
        ]
      : []),
    { key: 'add', label: 'Add exercise', icon: Plus, onPress: addPicker.open },
    { key: 'round-timer', label: 'Round timer', icon: AlarmClock, onPress: () => navigation.navigate('RoundTimer') },
    { key: 'leave', label: 'Leave for now (keeps progress)', icon: ChevronLeft, onPress: navigation.goBack },
    { key: 'abandon', label: 'Abandon workout', icon: LogOut, onPress: abandonWorkout, destructive: true, separated: true },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <WorkoutProgressHeader
        current={index + 1}
        total={blocks.length}
        pendingCount={player.pendingCount}
        isSyncing={player.isSyncing}
        onMenu={() => setShowMenu(true)}
      />
      <RestBar />

      {currentBlock.kind === 'superset' ? (
        <SupersetPlayer
          key={currentBlock.exercises.map((e) => e._id).join('-')}
          exercises={currentBlock.exercises}
          groupLabel={currentBlock.group}
          sessionId={sessionId}
          user={user ?? null}
          isFirstBlock={index === 0}
          isLastBlock={isLastBlock}
          savedState={state.supersetState[index]}
          substitutions={substitutions}
          onStateChange={(s) => dispatch({ type: 'setSuperset', block: index, state: s })}
          onRequestSwap={swapPicker.open}
          onRevertSwap={revert}
          onComplete={advance}
          onBack={goBack}
        />
      ) : (
        <SingleExercisePlayer key={index} />
      )}

      <WorkoutActionSheet visible={showMenu} actions={actions} onClose={() => setShowMenu(false)} />

      {[swapPicker, addPicker].map((picker, i) => (
        <ExercisePicker
          key={i}
          visible={picker.visible}
          exercises={exerciseTemplates}
          isCreating={isCreatingExercise}
          onSelect={picker.select}
          onCreateExercise={picker.create}
          onClose={picker.close}
        />
      ))}
    </View>
  );
};
