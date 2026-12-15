import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useTheme } from '@indy-kitty/theme';

/** Minimal structural shape — keeps the library free of domain types. */
export interface AvatarUser {
  _id: string;
  name: string;
  image_url?: string;
}

export type AvatarSize = 'small' | 'medium' | 'large';

export interface UserAvatarProps {
  user: AvatarUser;
  size?: AvatarSize;
}

const SIZE_MAP: Record<AvatarSize, number> = {
  small: 24,
  medium: 32,
  large: 48,
};

const FONT_SIZE_MAP: Record<AvatarSize, number> = {
  small: 10,
  medium: 12,
  large: 18,
};

export const UserAvatar: React.FC<UserAvatarProps> = ({ user, size = 'medium' }) => {
  const theme = useTheme();
  const dimensions = SIZE_MAP[size];
  const fontSize = FONT_SIZE_MAP[size];

  const getInitials = (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const getBackgroundColor = (id: string): string => {
    // Deterministic colour from the id, drawn from theme tokens so it re-themes.
    const palette = [
      theme.roles.accent,
      theme.roles.accent,
      theme.roles.accent,
      theme.roles.success,
      theme.roles.warning,
      theme.roles.danger,
      theme.colors.accent.info,
      theme.colors.accent.energy,
    ];
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return palette[Math.abs(hash) % palette.length];
  };

  if (user.image_url) {
    return (
      <Image
        source={{ uri: user.image_url }}
        style={[
          styles.image,
          {
            width: dimensions,
            height: dimensions,
            borderRadius: dimensions / 2,
          },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.initialsContainer,
        {
          width: dimensions,
          height: dimensions,
          borderRadius: dimensions / 2,
          backgroundColor: getBackgroundColor(user._id),
        },
      ]}
    >
      <Text
        style={[
          styles.initials,
          {
            fontSize,
            color: theme.roles.textOnAccent,
            fontFamily: theme.typography.fontFamily.semibold,
          },
        ]}
      >
        {getInitials(user.name)}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  image: {
    resizeMode: 'cover',
  },
  initialsContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    textAlign: 'center',
  },
});
