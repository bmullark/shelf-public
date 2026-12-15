import React from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { Button } from '@indy-kitty/ui-primitives';

interface FormFooterProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Optional outlined second action under the primary one (e.g. "More details", "Back"). */
  secondary?: { label: string; onPress: () => void; disabled?: boolean };
}

/**
 * Disabled actions keep their colour at half opacity, matching the wizard nav's
 * "Next" (`WeeklyWizardNav`), rather than the primitive's grey fill.
 */
const Dimmable: React.FC<{ disabled?: boolean; children: React.ReactNode }> = ({ disabled, children }) => (
  <View
    style={{ opacity: disabled ? 0.5 : 1 }}
    pointerEvents={disabled ? 'none' : 'auto'}
    accessibilityState={{ disabled: Boolean(disabled) }}
  >
    {children}
  </View>
);

/** Pinned bottom bar with the form's primary action. */
export const FormFooter: React.FC<FormFooterProps> = ({ label, onPress, loading, disabled, secondary }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        padding: theme.spacing.lg,
        paddingBottom: insets.bottom + theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderTopWidth: theme.shape.borderWidth,
        borderTopColor: theme.roles.borderStrong,
        gap: theme.spacing.sm,
      }}
    >
      <Dimmable disabled={disabled}>
        <Button onPress={onPress} loading={loading} fullWidth>
          {label}
        </Button>
      </Dimmable>
      {secondary && (
        <Dimmable disabled={secondary.disabled}>
          <Button onPress={secondary.onPress} variant="secondary" fullWidth>
            {secondary.label}
          </Button>
        </Dimmable>
      )}
    </View>
  );
};
