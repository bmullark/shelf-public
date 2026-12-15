import React from 'react';
import { Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Chip } from '@indy-kitty/ui-primitives';
import type { SubListType } from '@indy-kitty/shared';
import { DescriptionField, TextField } from '../form';

export type EventListKind = SubListType | 'guests';

export const EVENT_LIST_KINDS: { value: EventListKind; label: string }[] = [
  { value: 'standard', label: 'To-do' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'project', label: 'Project' },
  { value: 'guests', label: 'Guest list' },
];

interface EventSubListFieldsProps {
  kinds: { value: EventListKind; label: string }[];
  kind: EventListKind;
  name: string;
  description: string;
  isPrivate: boolean;
  /** Admins can share the list with everyone on the event; others make private ones. */
  isAdmin: boolean;
  onChange: (patch: { kind?: EventListKind; name?: string; description?: string; isPrivate?: boolean }) => void;
}

/** A list inside an event: its kind, name, description and who sees it. Used by the event's + menu
 *  and by the new-list form when adding to an existing event. */
export const EventSubListFields: React.FC<EventSubListFieldsProps> = ({ kinds, kind, name, description, isPrivate, isAdmin, onChange }) => {
  const theme = useTheme();
  const muted = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted };
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: theme.spacing.sm };

  return (
    <View style={{ gap: theme.spacing.md, marginBottom: theme.spacing.md }}>
      <View style={row}>
        {kinds.map((k) => (
          <Chip key={k.value} label={k.label} selected={kind === k.value} onPress={() => onChange({ kind: k.value })} />
        ))}
      </View>
      {kind === 'guests' ? (
        <Text style={muted}>RSVP tracking for a big event, like a wedding.</Text>
      ) : (
        <>
          <TextField label="Name" required value={name} onChangeText={(v) => onChange({ name: v })} selectTextOnFocus />
          <DescriptionField value={description} onChange={(v) => onChange({ description: v })} />
          <View>
            <View style={row}>
              {isAdmin && <Chip label="Everyone on the event" selected={!isPrivate} onPress={() => onChange({ isPrivate: false })} />}
              <Chip label="Only me" selected={isPrivate} onPress={() => onChange({ isPrivate: true })} />
            </View>
            <Text style={[muted, { marginTop: theme.spacing.xs }]}>
              {isPrivate ? 'Only you see the list and its row on the event.' : 'Everyone on the event can see and tick it off.'}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};
