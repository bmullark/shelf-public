import React, { useState } from 'react';
import { View, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { useGetGroupsQuery, useGetContactsQuery } from '@indy-kitty/shared';
import { Button, ScreenHeader, SegmentedControl } from '@indy-kitty/ui-primitives';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { ContactsSection, GroupsSection } from '../components/people';

type Segment = 'groups' | 'contacts';

/** Contacts and groups; reached from the More menu. */
export const PeopleScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [segment, setSegment] = useState<Segment>('groups');

  const groupsQuery = useGetGroupsQuery();
  const contactsQuery = useGetContactsQuery();
  const groups = groupsQuery.data?.groups || [];
  const contacts = contactsQuery.data?.contacts || [];
  const pendingCount = (contactsQuery.data?.receivedRequests || []).length;
  const active = segment === 'groups' ? groupsQuery : contactsQuery;

  const onAdd = () => (segment === 'groups' ? navigation.navigate('CreateGroup') : navigation.navigate('Contacts'));
  const contactsLabel = `Contacts · ${contacts.length}${pendingCount ? ` (${pendingCount} new)` : ''}`;

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader
        title="People"
        topInset={insets.top}
        onBack={() => navigation.goBack()}
        right={
          <Button size="small" onPress={onAdd}>
            {segment === 'groups' ? '+ New group' : '+ Add'}
          </Button>
        }
      />
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.md }}>
        <SegmentedControl
          value={segment}
          onChange={setSegment}
          options={[
            { value: 'groups', label: `Groups · ${groups.length}` },
            { value: 'contacts', label: contactsLabel },
          ]}
        />
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}
        refreshControl={
          <RefreshControl refreshing={active.isFetching && !active.isLoading} onRefresh={active.refetch} tintColor={theme.roles.accent} />
        }
      >
        {active.isLoading ? (
          <ActivityIndicator size="large" color={theme.roles.accentText} />
        ) : segment === 'groups' ? (
          <GroupsSection groups={groups} onOpen={(groupId) => navigation.navigate('GroupDetail', { groupId })} />
        ) : (
          <ContactsSection contacts={contacts} pendingCount={pendingCount} onManage={() => navigation.navigate('Contacts')} />
        )}
      </ScrollView>
    </View>
  );
};
