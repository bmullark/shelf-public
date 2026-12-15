import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft } from 'lucide-react-native';

interface WeeklyWizardNavProps {
  isFirst: boolean;
  isLast: boolean;
  onBack: () => void;
  onNext: () => void;
  /** Shows a Cancel link under the buttons; omit when the header already has one. */
  onCancel?: () => void;
  /** Disable the primary action (e.g. required fields missing). */
  disabled?: boolean;
  /** Show a spinner in place of the primary action label. */
  loading?: boolean;
  /** Override the primary action label (defaults to "Next" / "Done"). */
  nextLabel?: string;
}

/** Back / Next (or Done) footer for the weekly wizard. */
export const WeeklyWizardNav: React.FC<WeeklyWizardNavProps> = ({
  isFirst,
  isLast,
  onBack,
  onNext,
  onCancel,
  disabled = false,
  loading = false,
  nextLabel,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={{
        padding: theme.spacing.lg,
        paddingBottom: insets.bottom + theme.spacing.md,
        borderTopWidth: theme.shape.borderWidth,
        borderTopColor: theme.colors.neutral[200],
        gap: theme.spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        {!isFirst && (
          <Pressable
            onPress={onBack}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              paddingVertical: theme.spacing.md,
              paddingHorizontal: theme.spacing.lg,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.shape.borderWidth,
              borderColor: theme.colors.neutral[300],
            }}
          >
            <ChevronLeft size={18} color={theme.roles.text} />
            <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>Back</Text>
          </Pressable>
        )}
        <Pressable
          onPress={onNext}
          disabled={disabled || loading}
          style={{
            flex: 1,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
            alignItems: 'center',
            opacity: disabled || loading ? 0.5 : 1,
          }}
        >
          {loading ? (
            <ActivityIndicator color={theme.roles.textOnAccent} />
          ) : (
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.textOnAccent,
              }}
            >
              {nextLabel ?? (isLast ? 'Done' : 'Next')}
            </Text>
          )}
        </Pressable>
      </View>
      {onCancel && (
        <Pressable onPress={onCancel} style={{ paddingVertical: theme.spacing.sm, alignItems: 'center' }}>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>Cancel</Text>
        </Pressable>
      )}
    </View>
  );
};
