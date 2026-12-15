import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import type { PendingNotificationActions } from '@indy-kitty/shared';

/** Accept / Decline pair under a notification that awaits a response. */
export const AcceptDeclineButtons: React.FC<{ actions: PendingNotificationActions }> = ({ actions }) => {
  const theme = useTheme();
  const busy = actions.isAccepting || actions.isDeclining;
  const base = {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.md,
  };
  const label = (text: string, color: string) => (
    <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color }}>
      {text}
    </Text>
  );

  return (
    <View style={{ flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
      <Pressable
        onPress={actions.onAccept}
        disabled={busy}
        style={{ ...base, backgroundColor: theme.roles.accent }}
      >
        {actions.isAccepting ? (
          <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
        ) : (
          <>
            <Check size={16} color={theme.roles.textOnAccent} />
            {label('Accept', theme.roles.textOnAccent)}
          </>
        )}
      </Pressable>
      <Pressable
        onPress={actions.onDecline}
        disabled={busy}
        style={{
          ...base,
          backgroundColor: theme.roles.surface,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.borderStrong,
        }}
      >
        {actions.isDeclining ? (
          <ActivityIndicator size="small" color={theme.roles.text} />
        ) : (
          <>
            <X size={16} color={theme.roles.text} />
            {label('Decline', theme.roles.text)}
          </>
        )}
      </Pressable>
    </View>
  );
};
