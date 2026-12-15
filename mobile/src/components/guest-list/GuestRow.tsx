import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { guestStatus, GUEST_STATUS_LABEL, type Task } from '@indy-kitty/shared';

/** One guest: name, party, reply, and (if coming) day-after and dietary needs. */
export const GuestRow: React.FC<{ guest: Task }> = ({ guest }) => {
  const theme = useTheme();
  const status = guestStatus(guest);
  const coming = status === 'yes';
  const party = guest.rsvp?.party;
  const dietary = coming ? guest.rsvp?.dietary?.trim() : '';
  const dayAfter = coming && guest.rsvp?.dayAfter;

  const pill = {
    yes: { backgroundColor: theme.roles.accent, color: theme.roles.textOnAccent, borderColor: theme.roles.accent },
    no: { backgroundColor: theme.roles.danger, color: theme.roles.textOnAccent, borderColor: theme.roles.danger },
    pending: { backgroundColor: theme.colors.transparent, color: theme.roles.textSubtle, borderColor: theme.roles.borderStrong },
  }[status];

  const tag = (label: string, highlight = false) => (
    <Text
      key={label}
      style={{
        fontSize: theme.typography.fontSize.xs,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
        borderRadius: theme.borderRadius.full,
        overflow: 'hidden',
        backgroundColor: highlight ? theme.roles.accentSoft : theme.roles.surfaceRaised,
        color: highlight ? theme.roles.accent : theme.roles.textMuted,
      }}
    >
      {label}
    </Text>
  );

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.roles.border,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {guest.title}
        </Text>
        {party && party !== guest.title ? (
          <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle }}>{party}</Text>
        ) : null}
        {dayAfter || dietary ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.xs, marginTop: 2 }}>
            {dayAfter ? tag('Day after') : null}
            {dietary ? tag(dietary, true) : null}
          </View>
        ) : null}
      </View>
      <Text
        style={{
          fontSize: theme.typography.fontSize.xs,
          fontFamily: theme.typography.fontFamily.semibold,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 2,
          borderRadius: theme.borderRadius.full,
          borderWidth: theme.shape.borderWidth,
          overflow: 'hidden',
          ...pill,
        }}
      >
        {GUEST_STATUS_LABEL[status]}
      </Text>
    </View>
  );
};
