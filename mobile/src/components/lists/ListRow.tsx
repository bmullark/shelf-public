import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronRight, Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Badge } from '@indy-kitty/ui-primitives';
import type { List } from '@indy-kitty/shared';
import { MemberAvatars } from '../MemberAvatars';
import { LIST_CATEGORY_META } from '../../utils/listCategories';
import { isShared } from '../../utils/listsScreen';
import { coachNameOf, isAssignedToMe } from '../../utils/trainingProgramme';

interface ListRowProps {
  list: List;
  currentUserId: string | undefined;
  onPress: () => void;
  onLongPress?: () => void;
}

/** One list on the Lists tab: icon, name, item count, sharing and (for coach programmes) "From {coach}". */
export const ListRow: React.FC<ListRowProps> = ({ list, currentUserId, onPress, onLongPress }) => {
  const theme = useTheme();
  const Icon = LIST_CATEGORY_META[list.type].icon;
  const incomplete = list.incompleteCount ?? list.taskCount ?? 0;
  const coachName = isAssignedToMe(list, currentUserId) ? coachNameOf(list) : null;
  const shared = isShared(list) && !coachName;
  const members = Array.isArray(list.members) ? list.members : [];
  const others = members.filter((m) => typeof m === 'object' && m !== null && '_id' in m && m._id !== currentUserId);

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityHint={onLongPress ? 'Long press to archive or delete' : undefined}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        paddingVertical: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        borderRadius: theme.borderRadius.lg,
        backgroundColor: pressed ? theme.roles.surfaceHover : theme.roles.bg,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.border,
      })}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: theme.borderRadius.md,
          backgroundColor: theme.roles.surfaceHover,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={18} color={theme.roles.accentText} />
      </View>

      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
              flexShrink: 1,
            }}
            numberOfLines={1}
          >
            {list.name}
          </Text>
          {shared && <Users size={12} color={theme.roles.accentText} />}
        </View>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textSubtle, marginTop: 2 }}>
          {incomplete} {incomplete === 1 ? 'item' : 'items'}
          {shared && others.length > 0 ? ` · shared with ${others.length}` : ''}
        </Text>
      </View>

      {coachName && <Badge label={`From ${coachName}`} variant="primary" size="small" />}
      {shared && <MemberAvatars members={others} max={3} />}
      <ChevronRight size={18} color={theme.roles.textSubtle} />
    </Pressable>
  );
};
