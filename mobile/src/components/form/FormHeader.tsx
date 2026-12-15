import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft } from 'lucide-react-native';

interface FormHeaderProps {
  /** Left out on a wizard's first page, where the fields say what it is. */
  title?: string;
  subtitle?: string;
  onBack: () => void;
  /** "Back" for pushed screens, "Cancel" for create flows that discard a draft. */
  backLabel?: string;
  /** Optional content under the title, e.g. a step indicator. */
  children?: React.ReactNode;
}

/** Shared header for every create/edit form: back link, large title, optional subtitle. */
export const FormHeader: React.FC<FormHeaderProps> = ({ title, subtitle, onBack, backLabel = 'Back', children }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.lg,
        paddingTop: insets.top + theme.spacing.lg,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.colors.neutral[200],
        gap: theme.spacing.md,
      }}
    >
      <Pressable
        onPress={onBack}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, alignSelf: 'flex-start' }}
      >
        <ChevronLeft size={20} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.medium, color: theme.roles.accentText }}>{backLabel}</Text>
      </Pressable>
      {title || subtitle ? (
        <View>
          {title ? (
            <Text
              style={{
                fontSize: theme.typography.fontSize['2xl'],
                fontFamily: theme.typography.fontFamily.bold,
                color: theme.roles.text,
              }}
            >
              {title}
            </Text>
          ) : null}
          {subtitle ? (
            <Text
              style={{
                marginTop: title ? theme.spacing.xs : 0,
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.regular,
                color: theme.roles.textMuted,
              }}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );
};
