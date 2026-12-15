import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Users } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, Checkbox, ListRow, showDialog } from '@indy-kitty/ui-primitives';
import { useAddEventPeopleMutation, useGetContactsQuery, useGetGroupsQuery } from '@indy-kitty/shared';
import { useEventOverview } from './EventOverviewContext';

/** Invite contacts one by one, or a whole group at once. Each gets an invitation to accept. */
export const AddPeopleSheet: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { event, people, sheet, close } = useEventOverview();
  const { data: contactsData } = useGetContactsQuery();
  const { data: groupsData } = useGetGroupsQuery();
  const [addPeople, { isLoading }] = useAddEventPeopleMutation();
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const onEvent = new Set(people.filter((p) => p.status !== 'declined').map((p) => p.id));
  const contacts = (contactsData?.contacts ?? []).filter((c) => !onEvent.has(c._id));
  const groups = groupsData?.groups ?? [];

  const done = () => {
    setPicked(new Set());
    close();
  };

  const invite = async (body: { userIds?: string[]; groupId?: string }) => {
    try {
      const { added } = await addPeople({ listId: event._id, ...body }).unwrap();
      done();
      if (added === 0) showDialog('Nobody new', 'Everyone in that group is already on the event.');
    } catch {
      showDialog('Couldn’t add people', 'Please try again.');
    }
  };

  const toggle = (id: string) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const label = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: theme.spacing.md, marginBottom: theme.spacing.xs };

  return (
    <BottomSheet visible={sheet.kind === 'people'} onClose={done} title="Add people" bottomInset={insets.bottom}>
      <ScrollView style={{ maxHeight: 420 }}>
        {groups.length > 0 && <Text style={label}>Invite a group</Text>}
        {groups.map((g) => (
          <ListRow
            key={g._id}
            title={g.name}
            subtitle="Invite everyone in this group"
            leading={<Users size={18} color={theme.roles.accentText} />}
            onPress={() => invite({ groupId: g._id })}
          />
        ))}
        <Text style={label}>Contacts</Text>
        {contacts.length === 0 && (
          <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>Everyone in your contacts is already here.</Text>
        )}
        {contacts.map((c) => (
          <View key={c._id} style={{ paddingVertical: theme.spacing.xs }}>
            <Checkbox checked={picked.has(c._id)} onChange={() => toggle(c._id)} label={c.name} />
          </View>
        ))}
      </ScrollView>
      <Button onPress={() => invite({ userIds: [...picked] })} disabled={picked.size === 0} loading={isLoading} fullWidth style={{ marginTop: theme.spacing.md }}>
        {picked.size > 0 ? `Invite ${picked.size}` : 'Invite'}
      </Button>
    </BottomSheet>
  );
};
