import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CalendarDays, ChevronDown, ChevronRight, FolderKanban, ListChecks, Lock, ShoppingCart } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { subListProgressLabel, type SubListSummary } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { ListProgressBar } from './ListProgressBar';
import { SubListItems } from './SubListItems';

const ICONS = { shopping: ShoppingCart, project: FolderKanban, event: CalendarDays } as const;

/**
 * A list inside another, collapsed to its name and progress like a note card; tap to see,
 * tick and add its items. An event inside a list opens its own page instead.
 */
export const SubListCard: React.FC<{ list: SubListSummary; isPrivate?: boolean }> = ({ list, isPrivate }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [open, setOpen] = useState(false);
  const isEvent = list.type === 'event';
  const Icon = isPrivate ? Lock : ICONS[list.type as keyof typeof ICONS] ?? ListChecks;
  const Chevron = open ? ChevronDown : ChevronRight;
  const press = () => (isEvent ? navigation.navigate('ListDetail', { listId: list._id }) : setOpen((v) => !v));

  return (
    <View
      style={{
        backgroundColor: theme.roles.surface,
        borderRadius: theme.shape.radiusCard,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
        marginBottom: theme.spacing.sm,
      }}
    >
      <Pressable
        onPress={press}
        accessibilityRole="button"
        accessibilityState={isEvent ? undefined : { expanded: open }}
        accessibilityLabel={isEvent ? `Event: ${list.name}` : `List: ${list.name}, ${subListProgressLabel(list)}`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md }}
      >
        <Icon size={18} color={theme.roles.accentText} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: theme.spacing.sm }}>
            <Text style={{ flex: 1, fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }} numberOfLines={1}>
              {list.name}
            </Text>
            <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{subListProgressLabel(list)}</Text>
          </View>
          {list.total > 0 && <ListProgressBar done={list.done} total={list.total} />}
        </View>
        {isEvent ? <ChevronRight size={18} color={theme.roles.textMuted} /> : <Chevron size={18} color={theme.roles.textMuted} />}
      </Pressable>
      {open && <SubListItems list={list} />}
    </View>
  );
};
