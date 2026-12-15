import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '@indy-kitty/theme';
import { useGetUnreadNotificationCountQuery, useGetContactsQuery } from '@indy-kitty/shared';
import { Home as HomeIcon, List as ListIcon, CalendarDays, MoreHorizontal } from 'lucide-react-native';
import { HomeScreen } from '../screens/HomeScreen';
import { ListsScreen } from '../screens/ListsScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { MoreScreen } from '../screens/MoreScreen';

export type TabParamList = {
  TodayTab:
    | {
        openPlanWizard?: boolean;
        planDate?: string;
        openWeeklyWizard?: boolean;
        weekStartDate?: string;
      }
    | undefined;
  ListsTab: undefined;
  CalendarTab: undefined;
  MoreTab: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

export const TabNavigator: React.FC = () => {
  const theme = useTheme();
  const { data: notifData } = useGetUnreadNotificationCountQuery();
  const { data: contactsData } = useGetContactsQuery();

  const pendingContactCount = (contactsData?.receivedRequests || []).length;
  const unreadCount = notifData?.count || 0;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.roles.accent,
        tabBarInactiveTintColor: theme.roles.textSubtle,
        tabBarStyle: {
          backgroundColor: theme.roles.bg,
          borderTopColor: theme.roles.border,
          borderTopWidth: theme.shape.borderWidth,
          height: 64,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontFamily: theme.typography.fontFamily.semibold,
        },
      }}
    >
      <Tab.Screen
        name="TodayTab"
        component={HomeScreen}
        options={{
          title: 'Today',
          tabBarIcon: ({ color, size }) => <HomeIcon size={size} color={color} />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.roles.danger, color: theme.roles.text },
        }}
      />
      <Tab.Screen
        name="ListsTab"
        component={ListsScreen}
        options={{
          title: 'Lists',
          tabBarIcon: ({ color, size }) => <ListIcon size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="CalendarTab"
        component={CalendarScreen}
        options={{
          title: 'Calendar',
          tabBarIcon: ({ color, size }) => <CalendarDays size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="MoreTab"
        component={MoreScreen}
        options={{
          title: 'More',
          tabBarIcon: ({ color, size }) => <MoreHorizontal size={size} color={color} />,
          tabBarBadge: pendingContactCount > 0 ? pendingContactCount : undefined,
          tabBarBadgeStyle: { backgroundColor: theme.roles.danger, color: theme.roles.textOnAccent },
        }}
      />
    </Tab.Navigator>
  );
};
