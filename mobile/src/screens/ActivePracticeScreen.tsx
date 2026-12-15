import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator, ScrollView } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetTaskQuery,
  useCompleteTaskMutation,
  type List as ListType,
} from '@indy-kitty/shared';
import { X, Check } from 'lucide-react-native';
import type { RootStackParamList } from '../navigation/AppNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList, 'ActivePractice'>;
type ActivePracticeRoute = RouteProp<RootStackParamList, 'ActivePractice'>;

const formatElapsed = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export const ActivePracticeScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const route = useRoute<ActivePracticeRoute>();
  const insets = useSafeAreaInsets();
  const { taskId } = route.params;

  const { data: taskData, isLoading } = useGetTaskQuery(taskId);
  const [completeTask, { isLoading: isFinishing }] = useCompleteTaskMutation();

  const startRef = useRef<number>(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const tick = () => {
      setElapsedSeconds(Math.floor((Date.now() - startRef.current) / 1000));
    };
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, []);

  const task = taskData?.task;
  const listName = task?.list && typeof task.list !== 'string' ? (task.list as ListType).name : undefined;

  const handleFinish = async () => {
    const minutesPracticed = Math.max(1, Math.round(elapsedSeconds / 60));
    try {
      await completeTask({
        taskId,
        notes: notes.trim() || undefined,
        metadata: { minutesPracticed },
      }).unwrap();
      navigation.goBack();
    } catch (err) {
      console.error('Failed to log practice:', err);
      showDialog('Error', 'Could not save practice session.');
    }
  };

  const handleClose = () => {
    if (elapsedSeconds < 30) {
      navigation.goBack();
      return;
    }
    showDialog(
      'Discard practice?',
      `You've practiced for ${formatElapsed(elapsedSeconds)}. Discard without saving?`,
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.goBack() },
      ],
    );
  };

  if (isLoading || !task) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.roles.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={theme.roles.accentText} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg, paddingTop: insets.top }}>
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md, flexDirection: 'row', justifyContent: 'flex-end' }}>
        <Pressable onPress={handleClose} hitSlop={12}>
          <X size={24} color={theme.roles.text} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.xl, gap: theme.spacing.lg }}>
        <View style={{ alignItems: 'center', gap: theme.spacing.xs }}>
          {listName && (
            <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
              {listName}
            </Text>
          )}
          <Text
            style={{
              fontSize: theme.typography.fontSize.xl,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              textAlign: 'center',
            }}
          >
            {task.title}
          </Text>
        </View>

        <View style={{ alignItems: 'center', paddingVertical: theme.spacing.xl }}>
          <Text
            style={{
              fontSize: 72,
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.accentText,
              letterSpacing: 2,
            }}
          >
            {formatElapsed(elapsedSeconds)}
          </Text>
          <Text style={{ color: theme.roles.textMuted, marginTop: theme.spacing.sm }}>
            Practising
          </Text>
        </View>

        <View>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.medium,
              color: theme.roles.textMuted,
              marginBottom: theme.spacing.xs,
            }}
          >
            What did you work on?
          </Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. scales C major, sight-reading p.12"
            placeholderTextColor={theme.roles.textMuted}
            multiline
            numberOfLines={4}
            style={{
              backgroundColor: theme.roles.surface,
              color: theme.roles.text,
              borderRadius: theme.borderRadius.md,
              padding: theme.spacing.md,
              minHeight: 100,
              textAlignVertical: 'top',
            }}
          />
        </View>

        <Pressable
          onPress={handleFinish}
          disabled={isFinishing || elapsedSeconds < 30}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: theme.spacing.md,
            borderRadius: theme.borderRadius.md,
            backgroundColor: theme.roles.success,
            gap: theme.spacing.sm,
            opacity: isFinishing || elapsedSeconds < 30 ? 0.5 : 1,
          }}
        >
          {isFinishing ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <>
              <Check size={20} color={theme.roles.textOnAccent} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Finish practice
              </Text>
            </>
          )}
        </Pressable>
        {elapsedSeconds < 30 && (
          <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm, textAlign: 'center' }}>
            Finish enables after 30 seconds.
          </Text>
        )}
      </ScrollView>
    </View>
  );
};
