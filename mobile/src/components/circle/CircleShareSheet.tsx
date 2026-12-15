import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, SegmentedControl, showDialog } from '@indy-kitty/ui-primitives';
import {
  CIRCLE_DETAIL_OPTIONS,
  circleCelebrateLabel,
  circleDetailHint,
  useCreateCircleShareMutation,
  type CircleDetail,
  type CircleSubject,
} from '@indy-kitty/shared';
import { ShareAudienceList, type ShareAudience } from './ShareAudienceList';
import { ShareSubjectPicker, type ShareList } from './ShareSubjectPicker';
import { CircleSwitchRow } from './CircleSwitchRow';

interface CircleShareSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Open on "A list" with this list picked (from a list's page). */
  initialList?: ShareList | null;
}

/** Share my day, my week or a list with a contact or a group. They're invited and see nothing until they follow. */
export const CircleShareSheet: React.FC<CircleShareSheetProps> = ({ visible, onClose, initialList = null }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [createShare, { isLoading }] = useCreateCircleShareMutation();
  const [subject, setSubject] = useState<CircleSubject>(initialList ? 'list' : 'daily_plan');
  const [list, setList] = useState<ShareList | null>(initialList);
  const [audience, setAudience] = useState<ShareAudience | null>(null);
  const [detail, setDetail] = useState<CircleDetail>('progress');
  const [celebrate, setCelebrate] = useState(false);

  const initialId = initialList?._id;
  const initialName = initialList?.name;
  useEffect(() => {
    if (!visible || !initialId || !initialName) return;
    setSubject('list');
    setList({ _id: initialId, name: initialName });
  }, [visible, initialId, initialName]);

  const ready = Boolean(audience) && (subject !== 'list' || Boolean(list));

  const share = async () => {
    if (!audience || !ready) return;
    try {
      await createShare({ audience, subject, detail, celebrate, ...(subject === 'list' && list ? { list: list._id } : {}) }).unwrap();
      setAudience(null);
      onClose();
      showDialog('Invitation sent', 'They’ll see it once they follow.');
    } catch {
      showDialog('Couldn’t share', 'Please try again.');
    }
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Share with my circle" bottomInset={insets.bottom}>
      <View style={{ gap: theme.spacing.md }}>
        <ShareSubjectPicker subject={subject} list={list} onSubject={setSubject} onList={setList} />
        <ShareAudienceList picked={audience} onPick={setAudience} />
        <SegmentedControl options={CIRCLE_DETAIL_OPTIONS} value={detail} onChange={setDetail} />
        <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>{circleDetailHint(subject, detail)}</Text>
        <CircleSwitchRow label={circleCelebrateLabel(subject)} value={celebrate} onChange={setCelebrate} />
        <Button onPress={share} disabled={!ready} loading={isLoading} fullWidth>
          Share
        </Button>
      </View>
    </BottomSheet>
  );
};
