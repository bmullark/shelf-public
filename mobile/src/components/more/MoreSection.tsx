import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';

export type MoreRow = {
  key: string;
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  destructive?: boolean;
};

/** A titled group of rows on the More tab. */
export const MoreSection: React.FC<{ title: string; rows: MoreRow[] }> = ({ title, rows }) => {
  const theme = useTheme();
  return (
    <View style={{ marginBottom: theme.spacing.lg }}>
      <Text
        style={{
          fontSize: theme.typography.fontSize.xs,
          fontFamily: theme.typography.fontFamily.semibold,
          color: theme.roles.textSubtle,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
          paddingHorizontal: theme.spacing.lg,
          marginBottom: theme.spacing.sm,
        }}
      >
        {title}
      </Text>
      <View
        style={{
          marginHorizontal: theme.spacing.lg,
          borderRadius: theme.borderRadius.lg,
          backgroundColor: theme.roles.bg,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.border,
          overflow: 'hidden',
        }}
      >
        {rows.map((row, i) => (
          <Pressable
            key={row.key}
            onPress={row.onPress}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              paddingVertical: theme.spacing.md,
              paddingHorizontal: theme.spacing.lg,
              backgroundColor: pressed ? theme.roles.surfaceHover : 'transparent',
              borderBottomWidth: i === rows.length - 1 ? 0 : theme.shape.borderWidth,
              borderBottomColor: theme.roles.border,
            })}
          >
            {row.icon}
            <Text
              style={{
                flex: 1,
                fontSize: theme.typography.fontSize.base,
                color: row.destructive ? theme.roles.danger : theme.roles.text,
                fontFamily: theme.typography.fontFamily.medium,
              }}
            >
              {row.label}
            </Text>
            {!row.destructive && <ChevronRight size={18} color={theme.roles.textSubtle} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
};
