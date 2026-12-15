import React, { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
} from '@indy-kitty/shared';
import { ChevronLeft } from 'lucide-react-native';
import type { NotificationPreferences } from '@indy-kitty/shared';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'NotificationSettings'>;

export const NotificationSettingsScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { data, isLoading } = useGetNotificationPreferencesQuery();
  const [updatePrefs, { isLoading: isSaving }] = useUpdateNotificationPreferencesMutation();

  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (data?.preferences) {
      setPrefs(data.preferences as NotificationPreferences);
    }
  }, [data]);

  const set = (path: keyof NotificationPreferences, field: string, value: boolean | string) => {
    setPrefs((prev) => {
      if (!prev) return prev;
      return { ...prev, [path]: { ...(prev[path] as object), [field]: value } };
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!prefs) return;
    try {
      await updatePrefs({ preferences: prefs }).unwrap();
      setHasChanges(false);
      showDialog('Saved', 'Notification preferences updated');
    } catch {
      showDialog('Error', 'Failed to save preferences');
    }
  };

  if (isLoading || !prefs) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize['2xl'],
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
            }}
          >
            Notifications
          </Text>
          {hasChanges && (
            <Pressable
              onPress={handleSave}
              disabled={isSaving}
              style={{
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                backgroundColor: theme.roles.accent,
                borderRadius: theme.borderRadius.md,
              }}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
              ) : (
                <Text
                  style={{
                    fontSize: theme.typography.fontSize.sm,
                    fontFamily: theme.typography.fontFamily.semibold,
                    color: theme.roles.textOnAccent,
                  }}
                >
                  Save
                </Text>
              )}
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
        {/* Plan Reminders */}
        <Section title="Plan Reminders" theme={theme}>
          <ToggleRow
            label="Daily Plan Reminder"
            value={prefs.dailyPlanReminder.enabled}
            onValueChange={(v) => set('dailyPlanReminder', 'enabled', v)}
            theme={theme}
          />
          {prefs.dailyPlanReminder.enabled && (
            <SegmentPicker
              options={[
                { label: 'Morning (7 AM)', value: 'morning' },
                { label: 'Evening (8 PM)', value: 'evening' },
              ]}
              selected={prefs.dailyPlanReminder.time}
              onSelect={(v) => set('dailyPlanReminder', 'time', v)}
              theme={theme}
            />
          )}

          <ToggleRow
            label="Weekly Plan Reminder"
            value={prefs.weeklyPlanReminder.enabled}
            onValueChange={(v) => set('weeklyPlanReminder', 'enabled', v)}
            theme={theme}
          />
          {prefs.weeklyPlanReminder.enabled && (
            <SegmentPicker
              options={[
                { label: 'Sunday (8 PM)', value: 'sunday_evening' },
                { label: 'Monday (7 AM)', value: 'monday_morning' },
              ]}
              selected={prefs.weeklyPlanReminder.time}
              onSelect={(v) => set('weeklyPlanReminder', 'time', v)}
              theme={theme}
            />
          )}

          <ToggleRow
            label="Weekend Plan Reminder"
            sublabel="Friday at 6 PM"
            value={prefs.weekendPlanReminder.enabled}
            onValueChange={(v) => set('weekendPlanReminder', 'enabled', v)}
            theme={theme}
          />
        </Section>

        {/* Task Notifications */}
        <Section title="Task Notifications" theme={theme}>
          <ToggleRow
            label="Task Assigned to You"
            value={prefs.taskAssigned.push}
            onValueChange={(v) => set('taskAssigned', 'push', v)}
            theme={theme}
          />
          <ToggleRow
            label="Task Completed"
            value={prefs.taskCompleted.push}
            onValueChange={(v) => set('taskCompleted', 'push', v)}
            theme={theme}
          />
          <ToggleRow
            label="Task Status Changed"
            value={prefs.taskStatusChanged.push}
            onValueChange={(v) => set('taskStatusChanged', 'push', v)}
            theme={theme}
          />
        </Section>

        {/* Shared List Activity */}
        <Section title="Shared List Activity" theme={theme}>
          <ToggleRow
            label="Updates on Shared Lists"
            sublabel="Get notified when others add or complete tasks. Multiple updates in 15 min are combined into one."
            value={prefs.sharedListActivity.push}
            onValueChange={(v) => set('sharedListActivity', 'push', v)}
            theme={theme}
          />
        </Section>

        {/* Group Notifications */}
        <Section title="Group Notifications" theme={theme}>
          <ToggleRow
            label="Group Invitations"
            value={prefs.groupInvitation.push}
            onValueChange={(v) => set('groupInvitation', 'push', v)}
            theme={theme}
          />
          <ToggleRow
            label="Added to a Group"
            value={prefs.groupAdded.push}
            onValueChange={(v) => set('groupAdded', 'push', v)}
            theme={theme}
          />
          <ToggleRow
            label="Added to a Shared List"
            value={prefs.listShared.push}
            onValueChange={(v) => set('listShared', 'push', v)}
            theme={theme}
          />
        </Section>
      </ScrollView>
    </View>
  );
};

function Section({ title, children, theme }: { title: string; children: React.ReactNode; theme: ReturnType<typeof useTheme> }) {
  return (
    <View
      style={{
        backgroundColor: theme.roles.bg,
        borderRadius: theme.borderRadius.lg,
        padding: theme.spacing.lg,
      }}
    >
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textMuted,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          marginBottom: theme.spacing.md,
        }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

function ToggleRow({
  label,
  sublabel,
  value,
  onValueChange,
  theme,
}: {
  label: string;
  sublabel?: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={{ marginBottom: theme.spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text, flex: 1, paddingRight: theme.spacing.md }}>
          {label}
        </Text>
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: theme.colors.neutral[300], true: theme.roles.accent }}
          thumbColor={value ? theme.roles.accent : theme.colors.neutral[100]}
        />
      </View>
      {sublabel && (
        <Text
          style={{
            fontSize: theme.typography.fontSize.xs,
            color: theme.roles.textMuted,
            marginTop: theme.spacing.xs,
          }}
        >
          {sublabel}
        </Text>
      )}
    </View>
  );
}

function SegmentPicker({
  options,
  selected,
  onSelect,
  theme,
}: {
  options: { label: string; value: string }[];
  selected: string;
  onSelect: (v: string) => void;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onSelect(opt.value)}
            style={{
              flex: 1,
              paddingVertical: theme.spacing.sm,
              backgroundColor: active ? theme.roles.accent : theme.roles.surface,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
              borderWidth: theme.shape.borderWidth,
              borderColor: active ? theme.roles.accent : theme.roles.borderStrong,
            }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: active ? theme.roles.textOnAccent : theme.roles.text,
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
