import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { logout, useGetContactsQuery, useLogoutMutation, useUnregisterPushTokenMutation } from '@indy-kitty/shared';
import { unregisterFromPush } from '../utils/pushNotifications';
import {
  ChevronRight,
  History,
  CheckSquare,
  Bell,
  Heart,
  Home as HomeIcon,
  User as UserIcon,
  LogOut,
  Users,
  CalendarRange,
  AlarmClock,
  Bug,
  Archive,
  HeartHandshake,
} from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { UserAvatar } from '../components/UserAvatar';
import { MoreSection, type MoreRow } from '../components/more/MoreSection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

type Section = {
  title: string;
  rows: MoreRow[];
};

export const MoreScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth?.user);
  const refreshToken = useAppSelector((state) => state.auth?.refreshToken);
  const [apiLogout] = useLogoutMutation();
  const [unregisterPushToken] = useUnregisterPushTokenMutation();
  const { data: contactsData } = useGetContactsQuery();
  const pendingContacts = (contactsData?.receivedRequests || []).length;

  const iconColor = theme.roles.accent;

  const sections: Section[] = [
    {
      title: 'Planning',
      rows: [
        {
          key: 'plan-week',
          icon: <CalendarRange size={20} color={iconColor} />,
          label: 'Your week',
          onPress: () => navigation.navigate('WeekOverview'),
        },
      ],
    },
    {
      title: 'Activity',
      rows: [
        {
          key: 'people',
          icon: <Users size={20} color={iconColor} />,
          label: pendingContacts > 0 ? `People · ${pendingContacts} new` : 'People',
          onPress: () => navigation.navigate('People'),
        },
        {
          key: 'circle',
          icon: <HeartHandshake size={20} color={iconColor} />,
          label: 'Circle',
          onPress: () => navigation.navigate('Circle'),
        },
        {
          key: 'tasks',
          icon: <CheckSquare size={20} color={iconColor} />,
          label: 'All tasks',
          onPress: () => navigation.navigate('TaskList'),
        },
        {
          key: 'archive',
          icon: <Archive size={20} color={iconColor} />,
          label: 'Archive',
          onPress: () => navigation.navigate('Archive'),
        },
        {
          key: 'workout-history',
          icon: <History size={20} color={iconColor} />,
          label: 'Workout history',
          onPress: () => navigation.navigate('WorkoutHistory'),
        },
        {
          key: 'round-timer',
          icon: <AlarmClock size={20} color={iconColor} />,
          label: 'Round timer',
          onPress: () => navigation.navigate('RoundTimer'),
        },
        {
          key: 'notifications',
          icon: <Bell size={20} color={iconColor} />,
          label: 'Notifications',
          onPress: () => navigation.navigate('Notifications'),
        },
      ],
    },
    {
      title: 'Setup',
      rows: [
        {
          key: 'template-bank',
          icon: <Heart size={20} color={iconColor} />,
          label: 'Template bank',
          onPress: () => navigation.navigate('TemplateBank'),
        },
        {
          key: 'household',
          icon: <HomeIcon size={20} color={iconColor} />,
          label: 'Set up household',
          onPress: () => navigation.navigate('HouseholdWizard'),
        },
      ],
    },
    {
      title: 'Account',
      rows: [
        {
          key: 'profile',
          icon: <UserIcon size={20} color={iconColor} />,
          label: 'Profile',
          onPress: () => navigation.navigate('Settings'),
        },
        {
          key: 'notif-settings',
          icon: <Bell size={20} color={iconColor} />,
          label: 'Notification settings',
          onPress: () => navigation.navigate('NotificationSettings'),
        },
        {
          key: 'bug-report',
          icon: <Bug size={20} color={iconColor} />,
          label: 'Report a bug',
          onPress: () => navigation.navigate('BugReport', { from: 'More' }),
        },
        {
          key: 'logout',
          icon: <LogOut size={20} color={theme.roles.danger} />,
          label: 'Log out',
          onPress: async () => {
            await unregisterFromPush(unregisterPushToken);
            try {
              await apiLogout(refreshToken ? { refreshToken } : undefined).unwrap();
            } catch {
              // ignore API errors — local state is cleared regardless
            }
            dispatch(logout());
          },
          destructive: true,
        },
      ],
    },
  ];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.roles.bg, paddingTop: insets.top + theme.spacing.lg },
      ]}
    >
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.roles.border,
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.xl,
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          More
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingVertical: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}
      >
        {user && (
          <Pressable
            onPress={() => navigation.navigate('Settings')}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              paddingVertical: theme.spacing.lg,
              paddingHorizontal: theme.spacing.lg,
              marginHorizontal: theme.spacing.lg,
              marginBottom: theme.spacing.lg,
              borderRadius: theme.borderRadius.lg,
              backgroundColor: pressed ? theme.roles.surfaceHover : theme.roles.bg,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.roles.border,
            })}
          >
            <UserAvatar user={user} size="large" />
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.text,
                }}
                numberOfLines={1}
              >
                {user.name}
              </Text>
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: theme.roles.textSubtle,
                  marginTop: 2,
                }}
                numberOfLines={1}
              >
                {user.email}
              </Text>
            </View>
            <ChevronRight size={18} color={theme.roles.textSubtle} />
          </Pressable>
        )}

        {sections.map((section) => (
          <MoreSection key={section.title} title={section.title} rows={section.rows} />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});
