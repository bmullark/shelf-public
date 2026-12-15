import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, UserAvatar } from '@indy-kitty/ui-primitives';
import { nudgeLabel, type Encouragement } from '@indy-kitty/shared';

interface CircleMessageCardsProps {
  messages: Encouragement[];
  onDismiss: (id: string) => void;
}

const body = (message: Encouragement) => {
  if (message.kind === 'plan_note') return message.text;
  const label = nudgeLabel(message.template);
  return message.text ? `${label} — ${message.text}` : label;
};

/** Notes and nudges from your circle, as soft cards above the plan until dismissed. */
export const CircleMessageCards: React.FC<CircleMessageCardsProps> = ({ messages, onDismiss }) => {
  const theme = useTheme();
  if (!messages.length) return null;

  return (
    <View style={{ gap: theme.spacing.sm, paddingHorizontal: theme.spacing.lg, marginBottom: theme.spacing.sm }}>
      {messages.map((message) => (
        <View
          key={message._id}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
            padding: theme.spacing.md,
            borderRadius: theme.shape.radiusCard,
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <UserAvatar user={message.from} size="medium" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
              {message.kind === 'nudge' ? `${message.from.name} nudged you` : `From ${message.from.name}`}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{body(message)}</Text>
          </View>
          <Button variant="ghost" size="small" onPress={() => onDismiss(message._id)}>
            Thanks
          </Button>
        </View>
      ))}
    </View>
  );
};
