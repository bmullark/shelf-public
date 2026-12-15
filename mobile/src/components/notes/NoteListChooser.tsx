import React, { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, ListRow, SectionHeader } from '@indy-kitty/ui-primitives';
import { groupListsByCategory, useGetListsQuery } from '@indy-kitty/shared';
import { LIST_CATEGORY_META } from '../../utils/listCategories';
import { useNoteForm } from './NoteFormContext';

/** The lists, under category headings, in place of the form (a second modal over the
 *  form doesn't stack reliably). Picking one, or Back, returns to the form. */
export const NoteListChooser: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const theme = useTheme();
  const { form, dispatch } = useNoteForm();
  const { data } = useGetListsQuery();
  const groups = useMemo(() => groupListsByCategory(data?.lists ?? []), [data]);
  const chosenId = form.target.list?._id;

  return (
    <View style={{ gap: theme.spacing.md }}>
      <ScrollView style={{ maxHeight: 360 }} nestedScrollEnabled accessibilityLabel="Lists">
        {groups.map((group) => {
          const Icon = LIST_CATEGORY_META[group.type].icon;
          return (
            <View key={group.type}>
              <SectionHeader title={group.label} style={{ marginTop: theme.spacing.md }} />
              {group.lists.map((list) => (
                <ListRow
                  key={list._id}
                  title={list.name}
                  leading={<Icon size={18} color={theme.roles.textMuted} />}
                  trailing={list._id === chosenId ? <Check size={18} color={theme.roles.accentText} /> : undefined}
                  onPress={() => {
                    dispatch({ type: 'pickList', list });
                    onDone();
                  }}
                />
              ))}
            </View>
          );
        })}
      </ScrollView>
      <Button variant="secondary" onPress={onDone}>
        Back
      </Button>
    </View>
  );
};
