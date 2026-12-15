import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { IconButton } from '@indy-kitty/ui-primitives';
import { ChevronLeft, Plus, Edit, Users } from 'lucide-react-native';
import type { List } from '@indy-kitty/shared';
import { ListDescription } from '../lists/ListDescription';

interface ListDetailHeaderProps {
  list: List;
  itemCount: number;
  /** Replaces "n items", e.g. a project's "2 lists · 3 open tasks". */
  summary?: string;
  /** Screen-reader label for the + button. */
  addLabel?: string;
  onBack: () => void;
  onMembers: () => void;
  onEdit: () => void;
  onAdd: () => void;
}

/** List title, item count / due date, description and the members / edit / add actions (styled like the event header). */
export const ListDetailHeader: React.FC<ListDetailHeaderProps> = ({ list, itemCount, summary, addLabel = 'Add task', onBack, onMembers, onEdit, onAdd }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const sub = { fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted };

  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.lg,
        paddingTop: insets.top + theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.roles.border,
        gap: theme.spacing.sm,
      }}
    >
      <Pressable onPress={onBack} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
        <ChevronLeft size={20} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>Back</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize['2xl'], fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
            {list.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.xs }}>
            <Text style={sub}>{summary ?? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}</Text>
            {list.deadline && <Text style={sub}>· due {new Date(list.deadline).toLocaleDateString()}</Text>}
          </View>
          <ListDescription description={list.description} />
        </View>
        <IconButton accessibilityLabel="Members" onPress={onMembers}>
          <Users size={20} color={theme.roles.text} />
        </IconButton>
        <IconButton accessibilityLabel="Edit list" onPress={onEdit}>
          <Edit size={20} color={theme.roles.text} />
        </IconButton>
        <IconButton accessibilityLabel={addLabel} variant="accent" onPress={onAdd}>
          <Plus size={20} color={theme.roles.textOnAccent} />
        </IconButton>
      </View>
    </View>
  );
};
