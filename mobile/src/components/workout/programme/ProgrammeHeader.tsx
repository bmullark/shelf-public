import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Pencil, Plus } from 'lucide-react-native';
import type { List } from '@indy-kitty/shared';
import { ListDescription } from '../../lists/ListDescription';

interface ProgrammeHeaderProps {
  list: List;
  sessionCount: number;
  coachName: string | null;
  onBack: () => void;
  /** Absent when this user may not change the programme. */
  onEdit?: () => void;
  onAddSession?: () => void;
}

const HeaderButton: React.FC<{ label: string; icon: React.ReactNode; filled?: boolean; onPress: () => void }> = ({
  label,
  icon,
  filled = false,
  onPress,
}) => {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.xs,
        paddingVertical: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.accent,
        ...(filled ? { backgroundColor: theme.roles.accent } : {}),
      }}
    >
      {icon}
      <Text
        style={{
          fontSize: theme.typography.fontSize.sm,
          fontFamily: theme.typography.fontFamily.semibold,
          color: filled ? theme.roles.textOnAccent : theme.roles.accentText,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
};

/** A programme's page header: back, name, Edit and Add session, session count, coach and description. */
export const ProgrammeHeader: React.FC<ProgrammeHeaderProps> = ({ list, sessionCount, coachName, onBack, onEdit, onAddSession }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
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
      <Pressable onPress={onBack} style={{ marginBottom: theme.spacing.md }}>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>← Back to Programmes</Text>
      </Pressable>
      <Text
        style={{
          fontSize: theme.typography.fontSize['2xl'],
          fontFamily: theme.typography.fontFamily.bold,
          color: theme.roles.text,
        }}
      >
        {list.name}
      </Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.xs }}>
        <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
          {sessionCount} {sessionCount === 1 ? 'session' : 'sessions'}
          {coachName ? ` · from your coach ${coachName}` : ''}
        </Text>
        {onEdit && <HeaderButton label="Edit" icon={<Pencil size={14} color={theme.roles.accentText} />} onPress={onEdit} />}
        {onAddSession && (
          <HeaderButton label="Add session" filled icon={<Plus size={16} color={theme.roles.textOnAccent} />} onPress={onAddSession} />
        )}
      </View>
      <ListDescription description={list.description} />
    </View>
  );
};
