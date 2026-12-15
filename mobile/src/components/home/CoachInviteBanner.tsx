import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { UserPlus, ChevronRight } from 'lucide-react-native';
import { useTheme } from '@indy-kitty/theme';
import { useGetPendingInvitationsQuery } from '@indy-kitty/shared';
import type { RootStackParamList } from '../../navigation/AppNavigator';

/** Today prompt for a coaching invite waiting on this user (e.g. after signing up from an invite email). */
export const CoachInviteBanner: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data } = useGetPendingInvitationsQuery();
  const invite = data?.invitations?.[0];

  if (!invite) return null;
  const coach = invite.invitedBy?.name ?? 'A coach';

  return (
    <View style={{ paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.lg }}>
      <Pressable
        onPress={() => navigation.navigate('InviteAccept', { token: invite.token })}
        accessibilityRole="button"
        accessibilityLabel={`Review coaching invite from ${coach}`}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: theme.spacing.md,
          borderRadius: theme.borderRadius.md,
          backgroundColor: theme.roles.accentSoft,
          borderWidth: theme.shape.borderWidth,
          borderColor: theme.roles.accent,
        }}
      >
        <UserPlus size={20} color={theme.roles.accentText} />
        <View style={{ flex: 1 }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize.base,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
            }}
          >
            {coach} wants to coach you
          </Text>
          <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.textMuted }}>
            Accept to get their programmes here.
          </Text>
        </View>
        <ChevronRight size={20} color={theme.roles.textMuted} />
      </Pressable>
    </View>
  );
};
