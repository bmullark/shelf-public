import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, SegmentedControl, showDialog } from '@indy-kitty/ui-primitives';
import {
  CIRCLE_DETAIL_OPTIONS,
  circleCelebrateLabel,
  endOfToday,
  isPausedNow,
  shareAudienceName,
  shareFollowerSummary,
  shareSubjectLabel,
  useDeleteCircleShareMutation,
  useUpdateCircleShareMutation,
  type CircleShareSummary,
} from '@indy-kitty/shared';
import { CircleSwitchRow } from './CircleSwitchRow';

/** One share (my day, my week or a list): who sees it, how much, celebrations, and pause / stop. */
export const CircleShareRow: React.FC<{ share: CircleShareSummary }> = ({ share }) => {
  const theme = useTheme();
  const [update] = useUpdateCircleShareMutation();
  const [remove] = useDeleteCircleShareMutation();
  const paused = isPausedNow(share.pausedUntil);

  const stop = () =>
    showDialog(`Stop sharing with ${shareAudienceName(share)}?`, 'They lose access straight away.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Stop sharing', style: 'destructive', onPress: () => remove(share._id) },
    ]);

  return (
    <View style={{ paddingVertical: theme.spacing.md, borderBottomWidth: theme.shape.borderWidth, borderBottomColor: theme.roles.border, gap: theme.spacing.sm }}>
      <View>
        <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          {shareSubjectLabel(share.subject, share.list)} · {shareAudienceName(share)}
          {paused ? ' · paused today' : ''}
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{shareFollowerSummary(share)}</Text>
      </View>
      <SegmentedControl options={CIRCLE_DETAIL_OPTIONS} value={share.detail} onChange={(detail) => update({ id: share._id, detail })} />
      <CircleSwitchRow label={circleCelebrateLabel(share.subject)} value={share.celebrate} onChange={(celebrate) => update({ id: share._id, celebrate })} />
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <Button size="small" variant="secondary" onPress={() => update({ id: share._id, pausedUntil: paused ? null : endOfToday() })}>
          {paused ? 'Resume' : 'Pause today'}
        </Button>
        <Button size="small" variant="ghost" onPress={stop}>
          Stop sharing
        </Button>
      </View>
    </View>
  );
};
