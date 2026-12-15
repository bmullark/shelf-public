import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { useGetListQuotaStatusQuery } from '@indy-kitty/shared';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type Nav = NativeStackNavigationProp<RootStackParamList>;

/** Progress on each list's weekly target ("Jiu jitsu 2/3"); tap to open the list. */
export const WeeklyTargets: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<Nav>();
  const { data, isLoading } = useGetListQuotaStatusQuery();

  const items = data?.items ?? [];
  if (isLoading) return null;
  if (items.length === 0) {
    return (
      <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
        No weekly targets yet. Give a list a target (e.g. jiu jitsu 3× a week) from its settings.
      </Text>
    );
  }

  return (
    <View style={{ gap: theme.spacing.sm }}>
      {items.map(({ list, quota, completedThisWeek, remaining }) => {
        const ratio = Math.min(completedThisWeek / quota, 1);
        const isMet = remaining === 0;
        return (
          <Pressable
            key={list._id}
            onPress={() => navigation.navigate('ListDetail', { listId: list._id })}
          >
            <Card variant="outlined">
              <View style={{ gap: theme.spacing.sm }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.base,
                      fontFamily: theme.typography.fontFamily.medium,
                      color: theme.roles.text,
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {list.name}
                  </Text>
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.sm,
                      fontFamily: theme.typography.fontFamily.medium,
                      color: isMet ? theme.roles.accent : theme.roles.textMuted,
                    }}
                  >
                    {completedThisWeek}/{quota}
                    {isMet ? ' ✓' : ''}
                  </Text>
                </View>
                <View
                  style={{
                    height: 4,
                    backgroundColor: theme.roles.surface,
                    borderRadius: 2,
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      height: '100%',
                      width: `${ratio * 100}%`,
                      backgroundColor: isMet ? theme.roles.accent : theme.roles.accent,
                    }}
                  />
                </View>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </View>
  );
};
