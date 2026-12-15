import React, { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@indy-kitty/theme';
import { BottomSheet, Button, showDialog } from '@indy-kitty/ui-primitives';
import {
  useSetEventOccurrenceMutation,
  formatTimeRange,
  relativeDayLabel,
  type EventOccurrence,
  type EventOccurrenceStatus,
} from '@indy-kitty/shared';
import { MoveOccurrencePicker } from './MoveOccurrencePicker';

interface OccurrenceActionSheetProps {
  occurrence: EventOccurrence | null;
  onClose: () => void;
  /** Optional extra action, e.g. "Open event". */
  onOpenEvent?: (eventId: string) => void;
}

/** Cancel / move / restore a single occurrence of a recurring event. Only that
 *  week's occurrence changes; the series is untouched. */
export const OccurrenceActionSheet: React.FC<OccurrenceActionSheetProps> = ({ occurrence, onClose, onOpenEvent }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [setOccurrence, { isLoading }] = useSetEventOccurrenceMutation();
  const [moving, setMoving] = useState(false);

  useEffect(() => setMoving(false), [occurrence]);

  if (!occurrence) return null;

  const submit = async (status: EventOccurrenceStatus, extra: { newDate?: string; newStartTime?: string } = {}) => {
    try {
      await setOccurrence({ id: occurrence.event._id, date: occurrence.occurrenceDate, status, ...extra }).unwrap();
      onClose();
    } catch (err) {
      console.error('Failed to update occurrence:', err);
      showDialog('Error', 'Could not update this event. Please try again.');
    }
  };

  const overridden = occurrence.status !== 'scheduled';

  return (
    <BottomSheet visible onClose={onClose} title={occurrence.event.title} bottomInset={insets.bottom}>
      <Text style={{ color: theme.roles.textMuted, marginBottom: theme.spacing.md }}>
        {relativeDayLabel(occurrence.start)} · {formatTimeRange(occurrence)}
        {occurrence.status === 'cancelled' ? ' · cancelled' : ''}
      </Text>

      {moving ? (
        <MoveOccurrencePicker
          occurrence={occurrence}
          isSaving={isLoading}
          onCancel={() => setMoving(false)}
          onConfirm={(newDate, newStartTime) => submit('moved', { newDate, newStartTime })}
        />
      ) : (
        <View style={{ gap: theme.spacing.sm }}>
          {occurrence.status !== 'cancelled' && (
            <>
              <Button variant="secondary" onPress={() => setMoving(true)} fullWidth>Move this one</Button>
              <Button variant="danger" loading={isLoading} onPress={() => submit('cancelled')} fullWidth>
                Cancel this one
              </Button>
            </>
          )}
          {overridden && (
            <Button variant="secondary" loading={isLoading} onPress={() => submit('scheduled')} fullWidth>
              Restore original time
            </Button>
          )}
          {onOpenEvent && (
            <Button
              variant="ghost"
              onPress={() => {
                onClose();
                onOpenEvent(occurrence.event._id);
              }}
              fullWidth
            >
              Open event
            </Button>
          )}
        </View>
      )}
    </BottomSheet>
  );
};
