import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar, AvatarUser } from '../UserAvatar/UserAvatar';

export interface MemberAvatarsProps {
  /** May contain unpopulated ids; those are skipped. */
  members: Array<AvatarUser | string> | undefined;
  max?: number;
}

export const MemberAvatars: React.FC<MemberAvatarsProps> = ({ members, max = 3 }) => {
  const theme = useTheme();

  const populated = (members || []).filter(
    (m): m is AvatarUser =>
      typeof m === 'object' && m !== null && '_id' in m && 'name' in m
  );

  if (populated.length === 0) return null;

  const visible = populated.slice(0, max);
  const overflow = populated.length - visible.length;

  return (
    <View style={styles.row}>
      {visible.map((user, index) => (
        <View
          key={user._id}
          style={[
            styles.avatarWrap,
            {
              marginLeft: index === 0 ? 0 : -8,
              borderColor: theme.roles.bg,
              zIndex: visible.length - index,
            },
          ]}
        >
          <UserAvatar user={user} size="small" />
        </View>
      ))}
      {overflow > 0 && (
        <View
          style={[
            styles.overflow,
            {
              marginLeft: -8,
              backgroundColor: theme.colors.neutral[700],
              borderColor: theme.roles.bg,
            },
          ]}
        >
          <Text
            style={{
              color: theme.roles.text,
              fontSize: 10,
              fontFamily: theme.typography.fontFamily.semibold,
            }}
          >
            +{overflow}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    borderWidth: 2,
    borderRadius: 9999,
  },
  overflow: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
});
