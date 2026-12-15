import React from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Check } from 'lucide-react-native';
import { formatWeight } from '@indy-kitty/shared';
import type { Task, User } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type SummarySet = { setNumber: number; weight?: number; reps?: number };

interface WorkoutSummaryViewProps {
  completedLogs: Array<{ exercise: Task; sets: SummarySet[] }>;
  user: User | null;
  pendingCount?: number;
  isSyncing?: boolean;
}

export const WorkoutSummaryView: React.FC<WorkoutSummaryViewProps> = ({
  completedLogs,
  user,
  pendingCount = 0,
  isSyncing = false,
}) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.xl }}>
        <View style={{ alignItems: 'center', marginBottom: theme.spacing.xl }}>
          <Check size={64} color={theme.roles.accentText} />
          <Text
            style={{
              fontSize: theme.typography.fontSize['2xl'],
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              marginTop: theme.spacing.xl,
              textAlign: 'center',
            }}
          >
            Workout Complete!
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginTop: theme.spacing.sm }}>
            {completedLogs.length} {completedLogs.length === 1 ? 'exercise' : 'exercises'} logged
          </Text>
          {(isSyncing || pendingCount > 0) && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
              {isSyncing && <ActivityIndicator size="small" color={theme.roles.textMuted} />}
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                {isSyncing
                  ? 'Syncing offline sets…'
                  : `${pendingCount} set${pendingCount > 1 ? 's' : ''} pending sync`}
              </Text>
            </View>
          )}
        </View>

        <View style={{ gap: theme.spacing.md }}>
          {completedLogs.map((log, index) => (
            <View
              key={index}
              style={{
                backgroundColor: theme.roles.bg,
                borderRadius: theme.borderRadius.lg,
                padding: theme.spacing.lg,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.lg,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                  marginBottom: theme.spacing.md,
                }}
              >
                {log.exercise.title}
              </Text>
              {log.sets.length === 0 ? (
                <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                  No sets logged
                </Text>
              ) : (
                log.sets.map((set) => (
                  <View
                    key={set.setNumber}
                    style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: theme.spacing.xs }}
                  >
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
                      Set {set.setNumber}
                    </Text>
                    <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.text }}>
                      {set.weight ? `${formatWeight(set.weight, user)} × ` : ''}
                      {set.reps} reps
                    </Text>
                  </View>
                ))
              )}
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => navigation.navigate('Tabs')}
          style={{
            marginTop: theme.spacing.xl,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.textOnAccent,
            }}
          >
            Done
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};
