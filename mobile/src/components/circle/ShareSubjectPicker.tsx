import React from 'react';
import { View, ScrollView } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip, SegmentedControl } from '@indy-kitty/ui-primitives';
import { CIRCLE_SUBJECT_OPTIONS, useGetListsQuery, type CircleSubject } from '@indy-kitty/shared';

export type ShareList = { _id: string; name: string };

interface ShareSubjectPickerProps {
  subject: CircleSubject;
  list: ShareList | null;
  onSubject: (subject: CircleSubject) => void;
  onList: (list: ShareList) => void;
}

/** What to share: today's plan, the week's intentions, or one of my lists. */
export const ShareSubjectPicker: React.FC<ShareSubjectPickerProps> = ({ subject, list, onSubject, onList }) => {
  const theme = useTheme();
  const { data } = useGetListsQuery(undefined, { skip: subject !== 'list' });
  const lists = data?.lists ?? [];

  return (
    <View style={{ gap: theme.spacing.sm }}>
      <SegmentedControl options={CIRCLE_SUBJECT_OPTIONS} value={subject} onChange={onSubject} />
      {subject === 'list' && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.spacing.sm }}>
          {lists.map((l) => (
            <Chip key={l._id} label={l.name} selected={list?._id === l._id} onPress={() => onList({ _id: l._id, name: l.name })} />
          ))}
        </ScrollView>
      )}
    </View>
  );
};
