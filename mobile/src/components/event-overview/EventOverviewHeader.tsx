import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarDays, ChevronLeft, Edit, Plus } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { IconButton } from '@indy-kitty/ui-primitives';
import { eventWhenLabel } from '@indy-kitty/shared';
import { useEventOverview } from './EventOverviewContext';
import { EventPeopleAvatars } from './EventPeopleAvatars';
import { ListDescription } from '../lists/ListDescription';

/** Event name, when it is, who's on it (or its group), its description, and the edit (admins) / add actions. */
export const EventOverviewHeader: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { event, isAdmin, open, navigation } = useEventOverview();
  const when = eventWhenLabel(event);

  return (
    <View
      style={{
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.lg,
        paddingTop: insets.top + theme.spacing.md,
        backgroundColor: theme.roles.bg,
        borderBottomWidth: theme.shape.borderWidth,
        borderBottomColor: theme.roles.border,
        gap: theme.spacing.sm,
      }}
    >
      <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
        <ChevronLeft size={20} color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>Back</Text>
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: theme.typography.fontSize['2xl'], fontFamily: theme.typography.fontFamily.bold, color: theme.roles.text }}>
            {event.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, marginTop: theme.spacing.xs }}>
            <CalendarDays size={14} color={theme.roles.textMuted} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>{when ?? 'No date yet'}</Text>
          </View>
          <EventPeopleAvatars />
          <ListDescription description={event.description} />
        </View>
        {isAdmin && (
          <IconButton accessibilityLabel="Edit event" onPress={() => navigation.navigate('CreateListWizard', { listId: event._id })}>
            <Edit size={20} color={theme.roles.text} />
          </IconButton>
        )}
        <IconButton accessibilityLabel="Add to event" variant="accent" onPress={() => open({ kind: 'add' })}>
          <Plus size={20} color={theme.roles.textOnAccent} />
        </IconButton>
      </View>
    </View>
  );
};
