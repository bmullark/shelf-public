import React from 'react';
import { Pressable, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import type { List, Task } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { offersPractice } from '../../utils/listCategories';

/** "Start practice" for an open task on a hobby list; renders nothing otherwise. */
export const StartPracticeButton: React.FC<{ task: Task }> = ({ task }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const list = task.list && typeof task.list !== 'string' ? (task.list as List) : null;
  if (task.state === 'done' || !offersPractice(list?.type)) return null;

  return (
    <Pressable
      onPress={() => navigation.navigate('ActivePractice', { taskId: task._id })}
      accessibilityRole="button"
      style={{
        alignItems: 'center',
        paddingVertical: theme.spacing.md,
        backgroundColor: theme.roles.accent,
        borderRadius: theme.borderRadius.md,
      }}
    >
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textOnAccent }}>
        Start practice
      </Text>
    </Pressable>
  );
};
