import React, { useMemo, useState } from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetCalendarQuery,
  getMonthGrid,
  monthGridRange,
  bucketByDay,
} from '@indy-kitty/shared';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { CalendarHeader, MonthGrid } from '../components/calendar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

const now = new Date();

export const CalendarScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());

  const range = useMemo(() => monthGridRange(year, month), [year, month]);
  const days = useMemo(() => getMonthGrid(year, month), [year, month]);
  const { data, isLoading, isFetching, refetch } = useGetCalendarQuery(range);

  const buckets = useMemo(
    () => bucketByDay(data?.lists ?? [], data?.tasks ?? [], data?.occurrences ?? []),
    [data]
  );

  const step = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth());
  };

  const goToday = () => {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: theme.roles.surface,
        paddingTop: insets.top + theme.spacing.sm,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.lg,
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.lg,
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Calendar
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing['4xl'],
        }}
        refreshControl={
          <RefreshControl
            refreshing={isFetching && !isLoading}
            onRefresh={refetch}
            tintColor={theme.roles.accent}
          />
        }
      >
        <CalendarHeader year={year} month={month} onStep={step} onToday={goToday} />

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color={theme.roles.accentText}
            style={{ marginTop: theme.spacing['3xl'] }}
          />
        ) : (
          <MonthGrid
            days={days}
            buckets={buckets}
            onSelectDay={(day) => navigation.navigate('EventForm', { date: day.key })}
            onSelectList={(listId) => navigation.navigate('ListDetail', { listId })}
            onSelectTask={(taskId) => navigation.navigate('TaskDetail', { taskId })}
            onSelectEvent={(eventId) => navigation.navigate('EventDetail', { eventId })}
          />
        )}
      </ScrollView>

    </View>
  );
};
