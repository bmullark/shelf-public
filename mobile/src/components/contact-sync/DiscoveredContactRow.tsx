import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Check, Clock, UserPlus } from 'lucide-react-native';
import type { User } from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';
import type { DiscoveredUser } from '../../utils/contactDiscovery';

/** `contact` = already mutual · `requested` = request just sent · `none` = addable. */
export type ContactRelation = 'contact' | 'requested' | 'none';

interface DiscoveredContactRowProps {
  user: DiscoveredUser;
  /** Name from the local address book — usually friendlier than the account name. */
  localName: string;
  relation: ContactRelation;
  isAdding: boolean;
  onAdd: () => void;
}

export const DiscoveredContactRow: React.FC<DiscoveredContactRowProps> = ({
  user,
  localName,
  relation,
  isAdding,
  onAdd,
}) => {
  const theme = useTheme();

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        paddingVertical: theme.spacing.sm,
      }}
    >
      <UserAvatar user={user as unknown as User} size="medium" />
      <View style={{ flex: 1 }}>
        <Text
          style={{
            fontSize: theme.typography.fontSize.base,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.text,
          }}
          numberOfLines={1}
        >
          {localName}
        </Text>
        <Text
          style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}
          numberOfLines={1}
        >
          {user.email}
        </Text>
      </View>

      {relation !== 'none' ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
          }}
        >
          {relation === 'contact' ? (
            <Check size={14} color={theme.roles.textMuted} />
          ) : (
            <Clock size={14} color={theme.roles.textMuted} />
          )}
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            {relation === 'contact' ? 'Added' : 'Requested'}
          </Text>
        </View>
      ) : (
        <Pressable
          onPress={onAdd}
          disabled={isAdding}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            paddingVertical: theme.spacing.sm,
            paddingHorizontal: theme.spacing.md,
            backgroundColor: theme.roles.accent,
            borderRadius: theme.borderRadius.md,
          }}
        >
          {isAdding ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <>
              <UserPlus size={14} color={theme.roles.textOnAccent} />
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Add
              </Text>
            </>
          )}
        </Pressable>
      )}
    </View>
  );
};
