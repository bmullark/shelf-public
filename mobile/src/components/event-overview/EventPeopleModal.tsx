import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Badge, ListRow, Modal } from '@indy-kitty/ui-primitives';
import { ATTENDANCE_LABELS, attendanceSummary, type AttendanceStatus } from '@indy-kitty/shared';
import { UserAvatar } from '../UserAvatar';
import { useEventOverview } from './EventOverviewContext';

// Going takes the theme's accent so it sits with the rest of the page in every look.
const BADGE: Record<AttendanceStatus, 'primary' | 'warning' | 'default' | 'error'> = {
  going: 'primary',
  maybe: 'warning',
  invited: 'default',
  declined: 'error',
};

/** Everyone on the event with their reply, opened from the header's avatars. Admins tap
 *  someone to manage them. */
export const EventPeopleModal: React.FC = () => {
  const theme = useTheme();
  const { people, me, isAdmin, sheet, open, close } = useEventOverview();

  return (
    <Modal visible={sheet.kind === 'peopleList'} onClose={close} title="People">
      <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginBottom: theme.spacing.sm }}>{attendanceSummary(people)}</Text>
      <View style={{ gap: theme.spacing.xs }}>
        {people.map((p) => {
          const role = p.isOrganiser ? 'Organiser' : p.isAdmin ? 'Admin' : undefined;
          const manageable = isAdmin && !p.isOrganiser && p.id !== me?.id;
          return (
            <ListRow
              key={p.id}
              title={p.user?.name ?? 'Someone'}
              subtitle={role}
              leading={p.user ? <UserAvatar user={p.user} size="small" /> : undefined}
              trailing={<Badge label={ATTENDANCE_LABELS[p.status]} variant={BADGE[p.status]} size="small" />}
              onPress={manageable ? () => open({ kind: 'person', personId: p.id }) : undefined}
              style={{ backgroundColor: theme.roles.surface, borderRadius: theme.shape.radiusCard, opacity: p.status === 'declined' ? 0.6 : 1 }}
            />
          );
        })}
      </View>
    </Modal>
  );
};
