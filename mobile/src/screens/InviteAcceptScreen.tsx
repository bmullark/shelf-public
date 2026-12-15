import React from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { useGetInvitationQuery, useAcceptInvitationMutation, useDeclineInvitationMutation } from '@indy-kitty/shared';
import { inviteCopy } from '../utils/inviteCopy';
import { Users, UserPlus, AlertCircle } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { useAppSelector } from '../store/hooks';
import { UserAvatar } from '../components/UserAvatar';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'InviteAccept'>;
type ScreenRoute = RouteProp<RootStackParamList, 'InviteAccept'>;

export const InviteAcceptScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { token } = useRoute<ScreenRoute>().params;

  const isAuthenticated = useAppSelector((state) => state.auth?.isAuthenticated ?? false);
  const { data, isLoading, isError } = useGetInvitationQuery(token);
  const [acceptInvitation, { isLoading: isAccepting }] = useAcceptInvitationMutation();
  const [declineInvitation, { isLoading: isDeclining }] = useDeclineInvitationMutation();

  const invitation = data?.invitation;
  const inviterName = invitation?.invitedBy?.name ?? 'Someone';
  const isGroup = invitation?.type === 'group';
  const copy = inviteCopy(invitation?.type, inviterName);
  const invalid =
    isError ||
    (invitation && (invitation.expired || invitation.status !== 'pending'));

  const handleAccept = async () => {
    try {
      const result = await acceptInvitation(token).unwrap();
      if (result.type === 'group' && result.groupId) {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Tabs' }, { name: 'GroupDetail', params: { groupId: result.groupId } }],
        });
      } else {
        navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
      }
    } catch {
      // stay on screen; error surfaced by the invalid state on refetch
    }
  };

  const handleDecline = async () => {
    await declineInvitation(token).unwrap().catch(() => {});
    navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
  };

  const containerStyle = [
    styles.container,
    { backgroundColor: theme.roles.bg, paddingTop: insets.top },
  ];

  if (isLoading) {
    return (
      <View style={[containerStyle, styles.centered]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
      </View>
    );
  }

  if (invalid || !invitation) {
    return (
      <View style={[containerStyle, styles.centered]}>
        <AlertCircle size={48} color={theme.colors.neutral[300]} />
        <Text style={[styles.title, { color: theme.roles.text, marginTop: theme.spacing.md }]}>
          Invitation unavailable
        </Text>
        <Text style={[styles.subtitle, { color: theme.roles.textMuted }]}>
          This invite link is invalid, expired, or has already been used.
        </Text>
        <Pressable
          onPress={() => navigation.reset({ index: 0, routes: [{ name: isAuthenticated ? 'Tabs' : 'Login' }] })}
          style={[styles.primaryButton, { backgroundColor: theme.roles.accent, marginTop: theme.spacing.xl }]}
        >
          <Text style={[styles.primaryButtonText, { color: theme.roles.textOnAccent }]}>
            {isAuthenticated ? 'Go to app' : 'Back to login'}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[containerStyle, styles.centered]}>
      <View style={styles.iconWrap}>
        {invitation.invitedBy ? (
          <UserAvatar
            user={{ _id: 'inviter', name: inviterName, image_url: invitation.invitedBy.image_url }}
            size="large"
          />
        ) : (
          <Users size={48} color={theme.roles.accentText} />
        )}
      </View>

      <Text style={[styles.title, { color: theme.roles.text, marginTop: theme.spacing.lg }]}>
        {copy.title}
      </Text>
      {isGroup && invitation.group && (
        <Text style={[styles.groupName, { color: theme.roles.accentText }]}>
          {invitation.group.name}
        </Text>
      )}
      <Text style={[styles.subtitle, { color: theme.roles.textMuted }]}>
        {copy.body}
      </Text>

      {isAuthenticated && (
        <Pressable
          onPress={handleAccept}
          disabled={isAccepting}
          style={[styles.primaryButton, { backgroundColor: theme.roles.accent, marginTop: theme.spacing.xl }]}
        >
          {isAccepting ? (
            <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
          ) : (
            <View style={styles.buttonRow}>
              <UserPlus size={18} color={theme.roles.textOnAccent} />
              <Text style={[styles.primaryButtonText, { color: theme.roles.textOnAccent }]}>
                {copy.accept}
              </Text>
            </View>
          )}
        </Pressable>
      )}
      {isAuthenticated && copy.canDecline && (
        <Pressable onPress={handleDecline} disabled={isDeclining} style={[styles.linkButton, { marginTop: theme.spacing.sm }]}>
          <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
            {isDeclining ? 'Declining…' : 'Decline'}
          </Text>
        </Pressable>
      )}
      {!isAuthenticated && (
        <View style={{ width: '100%', marginTop: theme.spacing.xl, gap: theme.spacing.md }}>
          <Pressable
            onPress={() => navigation.navigate('Signup', { inviteToken: token })}
            style={[styles.primaryButton, { backgroundColor: theme.roles.accent }]}
          >
            <Text style={[styles.primaryButtonText, { color: theme.roles.textOnAccent }]}>
              {copy.signUp}
            </Text>
          </Pressable>
          <Pressable onPress={() => navigation.navigate('Login')} style={styles.linkButton}>
            <Text style={{ color: theme.roles.textMuted, fontSize: theme.typography.fontSize.sm }}>
              Already have an account?{' '}
              <Text style={{ color: theme.roles.accentText, fontFamily: theme.typography.fontFamily.semibold }}>
                Log in
              </Text>
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 24 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  iconWrap: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '700', textAlign: 'center' },
  groupName: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginTop: 4 },
  subtitle: { fontSize: 15, textAlign: 'center', marginTop: 8, lineHeight: 21 },
  primaryButton: { paddingVertical: 14, paddingHorizontal: 24, borderRadius: 12, alignItems: 'center', width: '100%' },
  primaryButtonText: { fontSize: 16, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  linkButton: { alignItems: 'center', paddingVertical: 8 },
});
