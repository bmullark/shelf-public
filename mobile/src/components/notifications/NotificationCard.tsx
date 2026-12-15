import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Bell, Calendar, CheckSquare, Dumbbell, HeartHandshake, PartyPopper, UserPlus, Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { formatNotificationTime, type AppNotification } from '@indy-kitty/shared';

const ICONS: Record<string, typeof Bell> = {
  task_assigned: CheckSquare,
  task_completed: CheckSquare,
  task_status_changed: CheckSquare,
  daily_plan_reminder: Calendar,
  weekly_plan_reminder: Calendar,
  weekend_plan_reminder: Calendar,
  group_invitation: UserPlus,
  contact_invitation: UserPlus,
  trainer_invitation: UserPlus,
  group_added: Users,
  programme_assigned: Dumbbell,
  circle_invitation: HeartHandshake,
  cheer_received: HeartHandshake,
  plan_note_received: HeartHandshake,
  nudge_received: HeartHandshake,
  circle_celebration: PartyPopper,
  circle_recap: HeartHandshake,
};

interface NotificationCardProps {
  notification: AppNotification;
  onPress: () => void;
  children?: React.ReactNode;
}

/** One row in the notifications inbox; `children` holds any accept/decline actions. */
export const NotificationCard: React.FC<NotificationCardProps> = ({ notification, onPress, children }) => {
  const theme = useTheme();
  const Icon = ICONS[notification.type] ?? Bell;

  return (
    <Pressable
      onPress={onPress}
      style={{
        padding: theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.borderStrong,
        borderLeftWidth: 4,
        borderLeftColor: theme.roles.accent,
      }}
    >
      <View style={{ flexDirection: 'row', gap: theme.spacing.md }}>
        <View style={{ marginTop: 2 }}>
          <Icon size={20} color={theme.roles.accentText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
              marginBottom: theme.spacing.xs,
            }}
          >
            {notification.title}
          </Text>
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              color: theme.roles.textMuted,
              marginBottom: theme.spacing.sm,
            }}
          >
            {notification.message}
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
            {formatNotificationTime(notification.createdAt)}
          </Text>
          {children}
        </View>
      </View>
    </Pressable>
  );
};
