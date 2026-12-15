import React, { useEffect, useState } from 'react';
import { View, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTheme } from '@indy-kitty/theme';
import { Button, ScreenHeader, SectionHeader } from '@indy-kitty/ui-primitives';
import { useGetCircleQuery, useUpdateCirclePreferencesMutation } from '@indy-kitty/shared';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { CircleInvitationsSection } from '../components/circle/CircleInvitationsSection';
import { CircleFollowingSection } from '../components/circle/CircleFollowingSection';
import { CircleShareRow } from '../components/circle/CircleShareRow';
import { CirclePreferencesSection } from '../components/circle/CirclePreferencesSection';
import { CircleShareSheet } from '../components/circle/CircleShareSheet';
import { CircleMomentCards } from '../components/circle/CircleMomentCards';
import { deviceTimezone } from '../components/circle/circleDates';

const todayKey = () => new Date().toISOString().split('T')[0];

/** Your circle: celebrations, invitations, who you follow, what you share, and what you receive. */
export const CircleScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const date = todayKey();
  const { data, isLoading } = useGetCircleQuery({ date });
  const [updatePreferences] = useUpdateCirclePreferencesMutation();
  const [sharing, setSharing] = useState(false);

  // Quiet hours and "today" for nudges follow the phone's timezone.
  const savedTimezone = data?.preferences.timezone;
  useEffect(() => {
    const tz = deviceTimezone();
    if (data && tz && tz !== savedTimezone) updatePreferences({ timezone: tz });
  }, [data, savedTimezone, updatePreferences]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.roles.bg }}>
      <ScreenHeader title="Circle" subtitle="Share how your day is going, cheer each other on" onBack={() => navigation.goBack()} topInset={insets.top} />
      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, paddingBottom: theme.spacing['4xl'] }}>
        {isLoading && <Text style={{ color: theme.roles.textMuted }}>Loading…</Text>}
        {data && (
          <>
            <View style={{ marginHorizontal: -theme.spacing.lg }}>
              <CircleMomentCards moments={data.moments} />
            </View>
            <CircleInvitationsSection invitations={data.invitations} />
            <CircleFollowingSection following={data.following} onOpenPerson={(userId) => navigation.navigate('PersonDay', { userId, date })} />
            <View style={{ marginBottom: theme.spacing.xl }}>
              <SectionHeader title="What I share" action={{ label: 'Share', onPress: () => setSharing(true) }} />
              {data.shares.length === 0 && (
                <>
                  <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted, marginBottom: theme.spacing.md }}>
                    Share your day, your week’s goals or a list. Nobody sees anything until they follow. Progress only by default.
                  </Text>
                  <Button onPress={() => setSharing(true)}>Share with my circle…</Button>
                </>
              )}
              {data.shares.map((share) => (
                <CircleShareRow key={share._id} share={share} />
              ))}
            </View>
            <CirclePreferencesSection preferences={data.preferences} />
          </>
        )}
      </ScrollView>
      <CircleShareSheet visible={sharing} onClose={() => setSharing(false)} />
    </View>
  );
};
