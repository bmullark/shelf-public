import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Card } from '@indy-kitty/ui-primitives';
import { TrainingHeader } from './TrainingHeader';

interface TrainingPromptCardProps {
  programmeName: string;
  coachName?: string | null;
  /** One line under the header, e.g. "Next: Session C". */
  children: React.ReactNode;
  actionLabel: string;
  onAction: () => Promise<unknown> | void;
}

/** Compact "Your training" card with one action, used by the planners. */
export const TrainingPromptCard: React.FC<TrainingPromptCardProps> = ({
  programmeName,
  coachName,
  children,
  actionLabel,
  onAction,
}) => {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      await onAction();
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <Card variant="outlined">
        <TrainingHeader eyebrow="Your training" title={programmeName} coachName={coachName} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
          <Text style={{ flex: 1, fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{children}</Text>
          <Button size="small" variant="secondary" onPress={run} loading={busy}>
            {actionLabel}
          </Button>
        </View>
      </Card>
    </View>
  );
};
