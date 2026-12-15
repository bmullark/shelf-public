import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Send } from 'lucide-react-native';
import type { LocalContact } from '../../utils/contactDiscovery';

interface InviteContactRowProps {
  contact: LocalContact;
  isInviting: boolean;
  onInvite: () => void;
}

export const InviteContactRow: React.FC<InviteContactRowProps> = ({ contact, isInviting, onInvite }) => {
  const theme = useTheme();
  const subtitle = contact.emails[0] || contact.phones[0] || '';

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
          numberOfLines={1}
        >
          {contact.name}
        </Text>
        {subtitle ? (
          <Text
            style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Pressable
        onPress={onInvite}
        disabled={isInviting}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
          paddingHorizontal: theme.spacing.md,
          borderRadius: theme.borderRadius.md,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.accent,
        }}
      >
        {isInviting ? (
          <ActivityIndicator size="small" color={theme.roles.accentText} />
        ) : (
          <>
            <Send size={14} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.accentText,
              }}
            >
              Invite
            </Text>
          </>
        )}
      </Pressable>
    </View>
  );
};
