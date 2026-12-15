import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Card } from '@indy-kitty/ui-primitives';
import { CalendarClock, ListChecks } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import type { WeekDeadline } from '../../utils/week';
import { dayByIndex } from './days';

interface WeeklyDeadlinesSectionProps {
  deadlines: WeekDeadline[];
}

export const WeeklyDeadlinesSection: React.FC<WeeklyDeadlinesSectionProps> = ({ deadlines }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  if (deadlines.length === 0) return null;

  return (
    <View style={{ marginBottom: theme.spacing.xl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginBottom: theme.spacing.md }}>
        <CalendarClock size={18} color={theme.roles.textMuted} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          Coming up this week
        </Text>
      </View>
      <View style={{ gap: theme.spacing.xs }}>
        {deadlines.map((d) => {
          const dayShort = dayByIndex(d.day)?.short ?? '';
          const row = (
            <Card key={`${d.kind}-${d.id}`} variant="outlined">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: theme.borderRadius.sm,
                    backgroundColor: theme.roles.accent + '22',
                  }}
                >
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.xs,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.accentText,
                    }}
                  >
                    {dayShort}
                  </Text>
                </View>
                <Text
                  style={{
                    flex: 1,
                    fontSize: theme.typography.fontSize.base,
                    color: theme.roles.text,
                  }}
                  numberOfLines={1}
                >
                  {d.title}
                </Text>
                {d.kind === 'list' && <ListChecks size={16} color={theme.roles.textMuted} />}
              </View>
            </Card>
          );

          // Only list deadlines are navigable (to their detail / run-up tasks).
          if (d.kind === 'list') {
            return (
              <Pressable key={`${d.kind}-${d.id}`} onPress={() => navigation.navigate('ListDetail', { listId: d.id })}>
                {row}
              </Pressable>
            );
          }
          return row;
        })}
      </View>
    </View>
  );
};
