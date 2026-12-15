import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft, ChevronRight, Bell } from 'lucide-react-native';

interface HomeHeaderProps {
  dateLabel: string;
  isToday: boolean;
  unreadCount: number;
  onPrevDay: () => void;
  onNextDay: () => void;
  onToday: () => void;
  onOpenNotifications: () => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  dateLabel,
  isToday,
  unreadCount,
  onPrevDay,
  onNextDay,
  onToday,
  onOpenNotifications,
}) => {
  const theme = useTheme();

  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.colors.neutral[200],
      }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        {/* Date Navigation */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flex: 1 }}>
          <Pressable onPress={onPrevDay} style={{ padding: theme.spacing.xs }}>
            <ChevronLeft size={24} color={theme.roles.text} />
          </Pressable>

          <Pressable onPress={onToday} style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize['2xl'],
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
                textAlign: 'center',
              }}
            >
              {dateLabel}
            </Text>
            {!isToday && (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.xs,
                  color: theme.roles.textMuted,
                  textAlign: 'center',
                  marginTop: 2,
                }}
              >
                Tap to return to today
              </Text>
            )}
          </Pressable>

          <Pressable onPress={onNextDay} style={{ padding: theme.spacing.xs }}>
            <ChevronRight size={24} color={theme.roles.text} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
          <Pressable onPress={onOpenNotifications} style={{ padding: theme.spacing.sm, position: 'relative' }}>
            <Bell size={24} color={theme.roles.text} />
            {unreadCount > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  backgroundColor: theme.roles.accent,
                  borderRadius: 10,
                  minWidth: 18,
                  height: 18,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 4,
                }}
              >
                <Text
                  style={{
                    fontSize: 10,
                    fontFamily: theme.typography.fontFamily.bold,
                    color: theme.roles.textOnAccent,
                  }}
                >
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
};
