import React, { useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { topLevelLists, useGetListsQuery, type List } from '@indy-kitty/shared';
import { ListIcon } from 'lucide-react-native';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useAppSelector } from '../store/hooks';
import { ListsHeader } from '../components/lists/ListsHeader';
import { ListSection } from '../components/lists/ListSection';
import { ListActionsSheet } from '../components/lists/ListActionsSheet';
import { filterLists, isShared, sectionOrder, type ListFilter } from '../utils/listsScreen';
import { listCategory } from '../utils/listCategories';

export const ListsScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const currentUserId = useAppSelector((state) => state.auth?.user?._id);
  const { data, isLoading, isFetching, refetch } = useGetListsQuery();
  const [filter, setFilter] = useState<ListFilter>('all');
  const [acting, setActing] = useState<List | null>(null);

  const lists = useMemo(() => topLevelLists(data?.lists ?? []), [data]);
  const filtered = useMemo(() => filterLists(lists, filter), [lists, filter]);
  const order = useMemo(() => sectionOrder(lists, currentUserId), [lists, currentUserId]);

  const openList = (list: List) => {
    if (list.type === 'workout') navigation.navigate('WorkoutPhase', { phaseId: list._id });
    else navigation.navigate('ListDetail', { listId: list._id });
  };

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.bg }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.roles.bg, paddingTop: insets.top + theme.spacing.lg },
      ]}
    >
      <ListsHeader
        filter={filter}
        onFilter={setFilter}
        counts={{ all: lists.length, shared: lists.filter(isShared).length, mine: lists.filter((l) => !isShared(l)).length }}
        onCreate={() => navigation.navigate('CreateListWizard', {})}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}
        refreshControl={
          <RefreshControl refreshing={isFetching && !isLoading} onRefresh={refetch} tintColor={theme.roles.accent} />
        }
      >
        {lists.length === 0 ? (
          <View style={styles.empty}>
            <ListIcon size={48} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.lg,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginTop: theme.spacing.lg,
              }}
            >
              No lists yet
            </Text>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.textMuted,
                textAlign: 'center',
                marginTop: theme.spacing.sm,
              }}
            >
              Tap “New” to create your first list.
            </Text>
          </View>
        ) : (
          order.map((type) => {
            const sectionLists = filtered.filter((l) => listCategory(l.type) === type);
            if (sectionLists.length === 0 && filter !== 'all') return null;
            return (
              <ListSection
                key={type}
                type={type}
                lists={sectionLists}
                currentUserId={currentUserId}
                onOpenList={openList}
                onLongPressList={setActing}
                onCreate={(initialType) =>
                  initialType === 'event' ? navigation.navigate('EventForm') : navigation.navigate('CreateListWizard', { initialType })
                }
              />
            );
          })
        )}
      </ScrollView>
      <ListActionsSheet list={acting} onClose={() => setActing(null)} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 80 },
});
