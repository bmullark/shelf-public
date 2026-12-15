import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { circleProgressLabel, circleProgressRatio, type CircleListView } from '@indy-kitty/shared';
import { CircleProgressBar } from './CircleProgressBar';
import { PersonDayItemRow } from './PersonDayItemRow';

/** A list someone shares with you: name, progress bar and, at titles detail, its items (read-only). */
export const PersonListCard: React.FC<{ list: CircleListView }> = ({ list }) => {
  const theme = useTheme();
  const { progress } = list;
  return (
    <View style={{ marginTop: theme.spacing.lg, gap: theme.spacing.xs }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        {list.name}
      </Text>
      <CircleProgressBar ratio={circleProgressRatio(progress)} complete={progress.total > 0 && progress.done === progress.total} />
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{circleProgressLabel(progress)}</Text>
      {list.items.map((item) => (
        <PersonDayItemRow key={item.task} item={item} />
      ))}
    </View>
  );
};
