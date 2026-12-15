import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { orderedCategories } from '../../utils/listCategories';
import type { ListFilter } from '../../utils/listsScreen';
import { Chip } from '@indy-kitty/ui-primitives';

interface ListsHeaderProps {
  filter: ListFilter;
  onFilter: (filter: ListFilter) => void;
  counts: { all: number; shared: number; mine: number };
  onCreate: () => void;
}

/** "Lists" title, New button and the filter chips. */
export const ListsHeader: React.FC<ListsHeaderProps> = ({ filter, onFilter, counts, onCreate }) => {
  const theme = useTheme();
  const chips: { key: ListFilter; label: string }[] = [
    { key: 'all', label: `All · ${counts.all}` },
    { key: 'shared', label: `Shared · ${counts.shared}` },
    { key: 'mine', label: `Mine · ${counts.mine}` },
    ...orderedCategories().map((cat) => ({ key: cat.type as ListFilter, label: cat.label })),
  ];

  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.roles.border,
      }}
    >
      <View
        style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: theme.spacing.md }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize.xl,
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Lists
        </Text>
        <Pressable
          onPress={onCreate}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            paddingVertical: theme.spacing.xs,
            paddingHorizontal: theme.spacing.md,
            borderRadius: theme.borderRadius.full,
            backgroundColor: theme.roles.accent,
          }}
        >
          <Plus size={16} color={theme.roles.text} />
          <Text
            style={{
              fontSize: theme.typography.fontSize.sm,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            New
          </Text>
        </Pressable>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: theme.spacing.sm, paddingVertical: theme.spacing.xs }}
      >
        {chips.map((chip) => (
          <Chip key={chip.key} label={chip.label} selected={filter === chip.key} onPress={() => onFilter(chip.key)} />
        ))}
      </ScrollView>
    </View>
  );
};
