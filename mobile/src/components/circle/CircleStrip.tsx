import React from 'react';
import { ScrollView, Pressable, Text, View } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Users } from 'lucide-react-native';
import type { CircleFollowing } from '@indy-kitty/shared';
import { CircleAvatar } from './CircleAvatar';

interface CircleStripProps {
  following: CircleFollowing[];
  invitationCount: number;
  onOpenPerson: (personId: string) => void;
  onOpenCircle: () => void;
}

const firstName = (name: string) => name.split(' ')[0];

/** Today's row of people you follow, each ringed by how their day is going. */
export const CircleStrip: React.FC<CircleStripProps> = ({ following, invitationCount, onOpenPerson, onOpenCircle }) => {
  const theme = useTheme();
  const caption = { fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted, marginTop: theme.spacing.xs };

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: theme.spacing.md, paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.sm }}>
      {following.map(({ person, day }) => (
        <Pressable
          key={person._id}
          accessibilityLabel={day.sharesDay ? `${person.name}: ${day.progress.done} of ${day.progress.total} done` : person.name}
          onPress={() => onOpenPerson(person._id)}
          style={{ alignItems: 'center', width: 64 }}
        >
          <CircleAvatar person={person} progress={day.progress} />
          <Text style={caption} numberOfLines={1}>{firstName(person.name)}</Text>
        </Pressable>
      ))}
      <Pressable accessibilityLabel="Your circle" onPress={onOpenCircle} style={{ alignItems: 'center', width: 64 }}>
        <View
          style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.roles.accentSoft,
          }}
        >
          <Users size={22} color={theme.roles.accentText} />
        </View>
        <Text style={caption} numberOfLines={1}>{invitationCount ? `${invitationCount} new` : 'Circle'}</Text>
      </Pressable>
    </ScrollView>
  );
};
