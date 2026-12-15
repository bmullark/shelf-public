import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import type { EventOccurrence } from '@indy-kitty/shared';
import { EventOccurrenceCard } from './EventOccurrenceCard';
import { OccurrenceActionSheet } from './OccurrenceActionSheet';

const INITIAL_VISIBLE = 4;

/** The next few occurrences of one event; tap to cancel / move / restore. */
export const UpcomingOccurrencesSection: React.FC<{ occurrences: EventOccurrence[] }> = ({ occurrences }) => {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [acting, setActing] = useState<EventOccurrence | null>(null);
  const visible = expanded ? occurrences : occurrences.slice(0, INITIAL_VISIBLE);

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <Text style={{ fontSize: theme.typography.fontSize.base, fontFamily: theme.typography.fontFamily.semibold, color: theme.roles.text }}>
        Coming up
      </Text>
      {occurrences.length === 0 && (
        <Text style={{ color: theme.roles.textMuted }}>No occurrences in the next 8 weeks.</Text>
      )}
      {visible.map((occ) => (
        <EventOccurrenceCard key={occ.occurrenceDate} occurrence={occ} showDay onPress={() => setActing(occ)} />
      ))}
      {occurrences.length > INITIAL_VISIBLE && (
        <Pressable onPress={() => setExpanded((v) => !v)} hitSlop={6}>
          <Text style={{ color: theme.roles.accentText, fontSize: theme.typography.fontSize.sm }}>
            {expanded ? 'Show fewer' : `Show all ${occurrences.length}`}
          </Text>
        </Pressable>
      )}
      <OccurrenceActionSheet occurrence={acting} onClose={() => setActing(null)} />
    </View>
  );
};
