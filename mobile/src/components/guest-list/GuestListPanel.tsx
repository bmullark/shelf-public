import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronDown, ChevronUp, Users } from 'lucide-react-native';
import {
  useGetListQuery,
  summariseGuests,
  filterGuests,
  sortGuests,
  partyNotes,
  type GuestFilter,
} from '@indy-kitty/shared';
import { GuestCounters } from './GuestCounters';
import { GuestFilterChips } from './GuestFilterChips';
import { GuestRow } from './GuestRow';
import { PartyNotes } from './PartyNotes';

interface GuestListPanelProps {
  listId: string;
  /** Start expanded (the guest list's own screen). */
  defaultOpen?: boolean;
}

/** An event's guest list: reply totals, expandable to every guest. */
export const GuestListPanel: React.FC<GuestListPanelProps> = ({ listId, defaultOpen = false }) => {
  const theme = useTheme();
  const { data, isLoading } = useGetListQuery(listId);
  const [open, setOpen] = useState(defaultOpen);
  const [filter, setFilter] = useState<GuestFilter>('all');

  const guests = useMemo(() => sortGuests((data?.tasks ?? []).filter((t) => !t.eventSchedule)), [data]);
  const summary = useMemo(() => summariseGuests(guests), [guests]);
  const notes = useMemo(() => partyNotes(guests), [guests]);
  const shown = filterGuests(guests, filter);
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View
      style={{
        marginBottom: theme.spacing.lg,
        padding: theme.spacing.md,
        gap: theme.spacing.md,
        borderRadius: theme.borderRadius.lg,
        borderWidth: theme.shape.borderWidth,
        borderColor: theme.roles.borderStrong,
        backgroundColor: theme.roles.surface,
      }}
    >
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? 'Hide guests' : 'Show guests'}
        style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}
      >
        <Users size={18} color={theme.roles.accentText} />
        <Text style={{ flex: 1, fontSize: theme.typography.fontSize.lg, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
          Guest list
        </Text>
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>{open ? 'Hide' : 'Show'}</Text>
        <Chevron size={16} color={theme.roles.accentText} />
      </Pressable>

      {isLoading ? (
        <ActivityIndicator color={theme.roles.accentText} />
      ) : (
        <GuestCounters summary={summary} />
      )}

      {open && !isLoading && (
        <View style={{ gap: theme.spacing.sm }}>
          <GuestFilterChips summary={summary} value={filter} onChange={setFilter} />
          {shown.length === 0 ? (
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
              {guests.length === 0 ? 'No guests yet.' : 'Nobody here.'}
            </Text>
          ) : (
            <View>
              {shown.map((g) => (
                <GuestRow key={g._id} guest={g} />
              ))}
            </View>
          )}
          {filter === 'all' && <PartyNotes notes={notes} />}
        </View>
      )}
    </View>
  );
};
