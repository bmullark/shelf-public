import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Calendar, X } from 'lucide-react-native';

/** Header for the daily plan wizard (close + title). */
export const DailyWizardHeader: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ padding: theme.spacing.lg, paddingTop: insets.top + theme.spacing.lg, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.colors.neutral[200] }}>
      <Pressable onPress={onClose} style={{ alignSelf: 'flex-end', marginBottom: theme.spacing.sm }}>
        <X size={24} color={theme.roles.textMuted} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <Calendar size={24} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.xl, fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
          Plan Your Day
        </Text>
      </View>
    </View>
  );
};

/** Footer for the daily plan wizard (Done commits; Cancel just closes). */
export const DailyWizardFooter: React.FC<{ onDone: () => void; onCancel: () => void }> = ({ onDone, onCancel }) => {
  const theme = useTheme();
  return (
    <View style={{ padding: theme.spacing.lg, borderTopWidth: theme.shape.borderWidth, borderTopColor: theme.colors.neutral[200], gap: theme.spacing.sm }}>
      <Pressable onPress={onDone} style={{ paddingVertical: theme.spacing.md, backgroundColor: theme.roles.accent, borderRadius: theme.borderRadius.md, alignItems: 'center' }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.textOnAccent }}>Done</Text>
      </Pressable>
      <Pressable onPress={onCancel} style={{ paddingVertical: theme.spacing.sm, alignItems: 'center' }}>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Cancel</Text>
      </Pressable>
    </View>
  );
};
