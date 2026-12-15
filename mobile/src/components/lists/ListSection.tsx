import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import type { List, ListType } from '@indy-kitty/shared';
import { LIST_CATEGORY_META } from '../../utils/listCategories';
import { ListRow } from './ListRow';

interface ListSectionProps {
  type: ListType;
  lists: List[];
  currentUserId: string | undefined;
  onOpenList: (list: List) => void;
  /** Long-press on a row (events: archive / delete). */
  onLongPressList?: (list: List) => void;
  onCreate: (type: ListType) => void;
}

/** A category heading with its lists, or a dashed "create one" prompt when empty. */
export const ListSection: React.FC<ListSectionProps> = ({ type, lists, currentUserId, onOpenList, onLongPressList, onCreate }) => {
  const theme = useTheme();
  const meta = LIST_CATEGORY_META[type];
  const Icon = meta.icon;

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.lg }}>
        <Icon size={16} color={theme.roles.accentText} />
        <Text
          style={{
            fontSize: theme.typography.fontSize.sm,
            fontFamily: theme.typography.fontFamily.semibold,
            color: theme.roles.textMuted,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
          }}
        >
          {meta.label}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textSubtle }}>
          {lists.length > 0 ? `· ${lists.length}` : ''}
        </Text>
      </View>

      {lists.length === 0 ? (
        <Pressable
          onPress={() => onCreate(type)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.sm,
            paddingVertical: theme.spacing.md,
            paddingHorizontal: theme.spacing.lg,
            borderRadius: theme.borderRadius.lg,
            borderWidth: theme.shape.borderWidth,
            borderStyle: 'dashed',
            borderColor: theme.roles.borderStrong,
          }}
        >
          <Plus size={16} color={theme.roles.accentText} />
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{meta.emptyCta}</Text>
        </Pressable>
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {lists.map((list) => (
            <ListRow key={list._id} list={list} currentUserId={currentUserId} onPress={() => onOpenList(list)}
              onLongPress={onLongPressList ? () => onLongPressList(list) : undefined}
            />
          ))}
        </View>
      )}
    </View>
  );
};
