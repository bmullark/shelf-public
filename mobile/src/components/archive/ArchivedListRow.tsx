import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { MoreHorizontal } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { IconButton } from '@indy-kitty/ui-primitives';
import { eventWhenLabel, type List } from '@indy-kitty/shared';
import { LIST_CATEGORY_META } from '../../utils/listCategories';

const archivedLabel = (iso?: string | null) =>
  iso ? `Archived ${new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Archived';

interface ArchivedListRowProps {
  list: List;
  onPress: () => void;
  onMore: () => void;
}

/** One archived list or past event: when it was (events) or when it was archived. */
export const ArchivedListRow: React.FC<ArchivedListRowProps> = ({ list, onPress, onMore }) => {
  const theme = useTheme();
  const Icon = LIST_CATEGORY_META[list.type].icon;
  const detail = list.type === 'event' ? eventWhenLabel(list) ?? archivedLabel(list.archivedAt) : archivedLabel(list.archivedAt);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onMore}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.md,
        paddingLeft: theme.spacing.lg,
        paddingRight: theme.spacing.sm,
        borderRadius: theme.borderRadius.lg,
        backgroundColor: pressed ? theme.roles.surfaceHover : theme.roles.bg,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
      })}
    >
      <Icon size={18} color={theme.roles.textMuted} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {list.name}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{detail}</Text>
      </View>
      <IconButton accessibilityLabel={`Actions for ${list.name}`} onPress={onMore}>
        <MoreHorizontal size={20} color={theme.roles.textMuted} />
      </IconButton>
    </Pressable>
  );
};
