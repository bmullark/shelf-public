import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetNotificationsQuery,
  useMarkNotificationAsReadMutation,
  useMarkAllNotificationsAsReadMutation,
  type AppNotification,
} from '@indy-kitty/shared';
import { ChevronLeft, Bell } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { notificationTarget } from '../utils/notificationRoute';
import { useNotificationActions } from '../hooks/useNotificationActions';
import { NotificationCard } from '../components/notifications/NotificationCard';
import { AcceptDeclineButtons } from '../components/notifications/AcceptDeclineButtons';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Notifications'>;

export const NotificationsScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();

  const { data, isLoading, refetch } = useGetNotificationsQuery({ limit: 50, skip: 0 });
  const [markAsRead] = useMarkNotificationAsReadMutation();
  const [markAllAsRead] = useMarkAllNotificationsAsReadMutation();
  const pendingActionsFor = useNotificationActions();

  const notifications = data?.notifications || [];

  const handleNotificationPress = async (notification: AppNotification) => {
    await markAsRead(notification._id).unwrap().catch(() => {});
    const target = notificationTarget(notification);
    // Route union is checked in notificationTarget; navigate's overloads can't take the union.
    if (target) (navigation.navigate as (name: string, params?: object) => void)(target.name, target.params);
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead().unwrap();
    } catch {
      showDialog('Error', 'Failed to dismiss all notifications');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.colors.neutral[200],
        }}
      >
        <Pressable onPress={() => navigation.goBack()} style={{ marginBottom: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <ChevronLeft size={20} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
              Back
            </Text>
          </View>
        </Pressable>
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Notifications
        </Text>
      </View>

      {/* Notifications List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg }}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
      >
        {isLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={theme.roles.accentText} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.empty}>
            <Bell size={48} color={theme.roles.textMuted} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginTop: theme.spacing.lg,
              }}
            >
              You&apos;re all caught up
            </Text>
          </View>
        ) : (
          <View style={{ gap: theme.spacing.sm }}>
            {notifications.map((notification: AppNotification) => {
              const actions = pendingActionsFor(notification);
              return (
                <NotificationCard
                  key={notification._id}
                  notification={notification}
                  onPress={() => handleNotificationPress(notification)}
                >
                  {actions && <AcceptDeclineButtons actions={actions} />}
                </NotificationCard>
              );
            })}

            {/* Dismiss all — only when more than one notification */}
            {notifications.length > 1 && (
              <Pressable
                onPress={handleMarkAllAsRead}
                style={{
                  marginTop: theme.spacing.sm,
                  paddingVertical: theme.spacing.md,
                  alignItems: 'center',
                  borderRadius: theme.borderRadius.md,
                  borderWidth: theme.shape.borderWidth,
                  borderColor: theme.roles.borderStrong,
                  backgroundColor: theme.roles.bg,
                }}
              >
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.sm,
                    color: theme.roles.textMuted,
                    fontFamily: theme.typography.fontFamily.semibold,
                  }}
                >
                  Dismiss all
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 100 },
});
