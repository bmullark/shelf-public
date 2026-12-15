import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { ScreenHeader, SegmentedControl } from '@indy-kitty/ui-primitives';
import { isGroupAdmin, useGetGroupQuery } from '@indy-kitty/shared';
import { useAppSelector } from '../store/hooks';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { AutoAcceptCard, GroupListsSection, GroupMembersSection, KittySection } from '../components/group-detail';

type Tab = 'kitty' | 'people' | 'lists';
const TABS: { label: string; value: Tab }[] = [
  { label: 'Kitty', value: 'kitty' },
  { label: 'People', value: 'people' },
  { label: 'Lists', value: 'lists' },
];

const typeLabel = (type?: string) => (type ? type[0].toUpperCase() + type.slice(1) : undefined);

/** A group: its shared kitty, its people and the lists it shares. */
export const GroupDetailScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { groupId } = useRoute<RouteProp<RootStackParamList, 'GroupDetail'>>().params;
  const me = useAppSelector((state) => state.auth.user?._id) ?? '';
  const { data, isLoading } = useGetGroupQuery(groupId);
  const [tab, setTab] = useState<Tab>('kitty');

  if (isLoading || !data) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: theme.spacing.md, backgroundColor: theme.roles.surface }}>
        {isLoading ? (
          <ActivityIndicator size="large" color={theme.roles.accentText} />
        ) : (
          <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.danger }}>Failed to load group</Text>
        )}
      </View>
    );
  }

  const { group } = data;

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader title={group.name} subtitle={typeLabel(group.type)} onBack={() => navigation.goBack()} topInset={insets.top} />
      <View style={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing.sm }}>
        <SegmentedControl options={TABS} value={tab} onChange={setTab} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: insets.bottom + theme.spacing.xl, gap: theme.spacing.xl }}>
        {tab === 'kitty' && <KittySection group={group} me={me} />}
        {tab === 'people' && (
          <>
            <GroupMembersSection group={group} />
            {isGroupAdmin(group, me) && <AutoAcceptCard group={group} />}
          </>
        )}
        {tab === 'lists' && <GroupListsSection groupId={groupId} />}
      </ScrollView>
    </View>
  );
};
