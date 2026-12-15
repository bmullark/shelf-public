import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar } from '@indy-kitty/ui-primitives';
import { useEventOverview } from './EventOverviewContext';

const SHOWN = 5;

/** Who's on the event: its group's name in a pill when it belongs to a group, otherwise
 *  overlapping initials. Tap for the people and their replies. */
export const EventPeopleAvatars: React.FC = () => {
  const theme = useTheme();
  const { event, people, open } = useEventOverview();
  const groupName = typeof event.group === 'object' ? event.group?.name : undefined;
  const attending = people.filter((p) => p.status !== 'declined');
  const extra = attending.length - SHOWN;
  const ring = { borderRadius: 999, borderWidth: 2, borderColor: theme.roles.bg };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="People on the event"
      onPress={() => open({ kind: 'peopleList' })}
      hitSlop={6}
      style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginTop: theme.spacing.sm, alignSelf: 'flex-start' }}
    >
      {groupName ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.xs,
            paddingHorizontal: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
            borderRadius: theme.shape.radiusChip,
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <Users size={14} color={theme.roles.accentText} />
          <Text style={{ fontSize: theme.typography.fontSize.sm, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.accentText }}>{groupName}</Text>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row' }}>
            {attending.slice(0, SHOWN).map((p, i) =>
              p.user ? (
                <View key={p.id} style={[ring, { marginLeft: i === 0 ? 0 : -theme.spacing.sm }]}>
                  <UserAvatar user={p.user} size="small" />
                </View>
              ) : null
            )}
          </View>
          {extra > 0 && <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>+{extra}</Text>}
        </>
      )}
    </Pressable>
  );
};
