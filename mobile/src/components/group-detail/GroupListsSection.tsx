import React from 'react';
import { View } from 'react-native';
import { List as ListIcon } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, EmptyState, ListRow, SectionHeader } from '@indy-kitty/ui-primitives';
import { useGetGroupListsQuery } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';

/** The lists shared with this group, plus "Add list" into the create-list wizard. */
export const GroupListsSection: React.FC<{ groupId: string }> = ({ groupId }) => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data } = useGetGroupListsQuery(groupId);
  const lists = data?.lists ?? [];
  return (
    <View>
      <SectionHeader
        title={`Shared lists (${lists.length})`}
        right={
          <Button size="small" onPress={() => navigation.navigate('CreateListWizard', { groupId })}>
            Add list
          </Button>
        }
      />
      {lists.length === 0 ? (
        <EmptyState icon={<ListIcon size={32} color={theme.roles.textMuted} />} title="No shared lists yet" message="Create a list and assign it to this group." />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {lists.map((list) => (
            <ListRow
              key={list._id}
              title={list.name}
              showChevron
              onPress={() => navigation.navigate('ListDetail', { listId: list._id })}
              style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard }}
            />
          ))}
        </View>
      )}
    </View>
  );
};
