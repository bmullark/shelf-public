import React from 'react';
import { Pressable, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { ChevronRight, ListTree } from 'lucide-react-native';
import { subListProgressLabel, type SubListSummary } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';

/** "Wedding website 3/7 ›": the list a task opens; tap to open it. */
export const SubListChip: React.FC<{ subList: SubListSummary }> = ({ subList }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Pressable
      onPress={() => navigation.navigate('ListDetail', { listId: subList._id })}
      accessibilityRole="button"
      accessibilityLabel={`Open ${subList.name}, ${subListProgressLabel(subList)}`}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        marginTop: 4,
        paddingVertical: 2,
        paddingHorizontal: theme.spacing.sm,
        borderRadius: theme.borderRadius.full,
        backgroundColor: theme.roles.surface,
      }}
    >
      <ListTree size={12} color={theme.roles.accentText} />
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.accentText }} numberOfLines={1}>
        {subList.name} · {subListProgressLabel(subList)}
      </Text>
      <ChevronRight size={12} color={theme.roles.accentText} />
    </Pressable>
  );
};
