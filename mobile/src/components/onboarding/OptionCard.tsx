import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Check, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';

interface OptionCardProps {
  icon?: LucideIcon;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  /** Radio (single choice), checkbox (multi choice) or button (an action) for screen readers. */
  role?: 'radio' | 'checkbox' | 'button';
}

/** Selectable card used by the welcome wizard's choice steps. */
export const OptionCard: React.FC<OptionCardProps> = ({ icon: Icon, title, subtitle, selected, onPress, role = 'checkbox' }) => {
  const theme = useTheme();
  const accent = theme.roles.accent;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={role === 'button' ? undefined : { checked: selected }}
      accessibilityLabel={title}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        padding: theme.spacing.md,
        borderRadius: theme.borderRadius.md,
        borderWidth: selected ? 2 : 1,
        borderColor: selected ? accent : theme.roles.borderStrong,
        backgroundColor: selected ? theme.roles.accentSoft : theme.roles.bg,
      }}
    >
      {Icon && <Icon size={22} color={selected ? accent : theme.roles.textMuted} />}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{subtitle}</Text>
        ) : null}
      </View>
      {selected && <Check size={20} color={accent} />}
    </Pressable>
  );
};
