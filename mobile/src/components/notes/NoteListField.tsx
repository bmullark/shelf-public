import React, { useEffect, useMemo } from 'react';
import { useTheme } from '@indy-kitty/theme';
import { defaultNoteList, useGetListsQuery } from '@indy-kitty/shared';
import { SelectField } from '../form';
import { LIST_CATEGORY_META } from '../../utils/listCategories';
import { useNoteForm } from './NoteFormContext';

/** Which list it goes on: the same picker row as the task form. Starts on the To Do list;
 *  `onChoose` swaps the sheet to the list chooser. */
export const NoteListField: React.FC<{ onChoose: () => void }> = ({ onChoose }) => {
  const theme = useTheme();
  const { form, dispatch } = useNoteForm();
  const { data } = useGetListsQuery();
  const lists = useMemo(() => data?.lists ?? [], [data]);
  const chosen = form.target.list;
  const Icon = chosen ? LIST_CATEGORY_META[chosen.type]?.icon : undefined;

  useEffect(() => {
    const fallback = defaultNoteList(lists);
    if (!chosen && fallback) dispatch({ type: 'pickList', list: fallback });
  }, [chosen, lists, dispatch]);

  return (
    <SelectField
      label="List"
      value={chosen?.name}
      placeholder="Choose a list"
      leading={Icon ? <Icon size={18} color={theme.roles.textMuted} /> : undefined}
      onPress={onChoose}
    />
  );
};
