import React from 'react';
import { Text, Pressable, ScrollView } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { UserAvatar } from '@indy-kitty/ui-primitives';
import { Users } from 'lucide-react-native';
import { useGetContactsQuery, useGetGroupsQuery } from '@indy-kitty/shared';

export type ShareAudience = { group: string } | { user: string };

const same = (a: ShareAudience | null, b: ShareAudience) => JSON.stringify(a) === JSON.stringify(b);

/** Pick one group or contact to share with. */
export const ShareAudienceList: React.FC<{ picked: ShareAudience | null; onPick: (audience: ShareAudience) => void }> = ({ picked, onPick }) => {
  const theme = useTheme();
  const { data: contactsData } = useGetContactsQuery();
  const { data: groupsData } = useGetGroupsQuery();
  const contacts = contactsData?.contacts ?? [];
  const groups = groupsData?.groups ?? [];

  const row = (key: string, audience: ShareAudience, label: string, leading: React.ReactNode) => (
    <Pressable
      key={key}
      accessibilityRole="radio"
      accessibilityState={{ selected: same(picked, audience) }}
      onPress={() => onPick(audience)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        padding: theme.spacing.sm,
        borderRadius: theme.shape.radiusControl,
        backgroundColor: same(picked, audience) ? theme.roles.accentSoft : undefined,
      }}
    >
      {leading}
      <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.text }}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView style={{ maxHeight: 220 }}>
      {groups.map((g) => row(`g${g._id}`, { group: g._id }, g.name, <Users size={24} color={theme.roles.accentText} />))}
      {contacts.map((c) => row(`u${c._id}`, { user: c._id }, c.name, <UserAvatar user={c} size="small" />))}
      {!groups.length && !contacts.length && <Text style={{ color: theme.roles.textMuted }}>Add a contact or a group in People first.</Text>}
    </ScrollView>
  );
};
