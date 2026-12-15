import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { ChevronLeft, Contact as ContactIcon, ShieldCheck } from 'lucide-react-native';
import { useRequestContactMutation } from '@indy-kitty/shared';
import { useContactSync } from '../hooks/useContactSync';
import { useShareInvite } from '../hooks/useShareInvite';
import { ContactSyncResults } from '../components/contact-sync/ContactSyncResults';

export const ContactSyncScreen: React.FC = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const { status, result, sync } = useContactSync();
  const [requestContact] = useRequestContactMutation();
  const { shareInvite } = useShareInvite();

  const [addingUserId, setAddingUserId] = useState<string | null>(null);
  const [requestedUserIds, setRequestedUserIds] = useState<Set<string>>(new Set());
  const [invitingContactId, setInvitingContactId] = useState<string | null>(null);

  const handleAdd = async (userId: string) => {
    setAddingUserId(userId);
    try {
      await requestContact(userId).unwrap();
      setRequestedUserIds((prev) => new Set(prev).add(userId));
    } catch (err) {
      const message = (err as { data?: { error?: string } })?.data?.error;
      showDialog('Could not send request', message || 'Please try again.');
    } finally {
      setAddingUserId(null);
    }
  };

  const handleInvite = async (contactId: string) => {
    setInvitingContactId(contactId);
    try {
      await shareInvite({ type: 'contact' }, 'Join me on Shelf:');
    } finally {
      setInvitingContactId(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.lg,
          paddingTop: insets.top + theme.spacing.lg,
          backgroundColor: theme.roles.bg,
          borderBottomWidth: theme.shape.borderWidth,
          borderBottomColor: theme.colors.neutral[200],
        }}
      >
        <Pressable onPress={() => navigation.goBack()} style={{ marginBottom: theme.spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <ChevronLeft size={20} color={theme.roles.accentText} />
            <Text style={{ fontSize: theme.typography.fontSize.sm, color: theme.roles.accentText }}>
              Back
            </Text>
          </View>
        </Pressable>
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
          }}
        >
          Find contacts
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}
      >
        {status === 'idle' && (
          <View style={{ alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xl }}>
            <ContactIcon size={48} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.textMuted,
                textAlign: 'center',
              }}
            >
              See which of your phone contacts are already on Shelf, and invite the ones who aren&apos;t.
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
              <ShieldCheck size={14} color={theme.roles.textMuted} />
              <Text style={{ fontSize: theme.typography.fontSize.xs, color: theme.roles.textMuted }}>
                Your contacts are hashed on this device — never uploaded.
              </Text>
            </View>
            <Pressable
              onPress={sync}
              style={{
                marginTop: theme.spacing.sm,
                paddingVertical: theme.spacing.md,
                paddingHorizontal: theme.spacing.xl,
                backgroundColor: theme.roles.accent,
                borderRadius: theme.borderRadius.md,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Sync contacts
              </Text>
            </Pressable>
          </View>
        )}

        {status === 'syncing' && (
          <ActivityIndicator size="large" color={theme.roles.accentText} style={{ marginTop: 60 }} />
        )}

        {(status === 'denied' || status === 'error') && (
          <View style={{ alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.xl }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.textMuted,
                textAlign: 'center',
              }}
            >
              {status === 'denied'
                ? 'Contacts permission was denied. Enable it in Settings to find friends on Shelf.'
                : 'Something went wrong reading your contacts. Please try again.'}
            </Text>
            <Pressable
              onPress={sync}
              style={{
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.lg,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.accent,
              }}
            >
              <Text
                style={{
                  fontSize: theme.typography.fontSize.sm,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.accentText,
                }}
              >
                Try again
              </Text>
            </Pressable>
          </View>
        )}

        {status === 'done' && (
          <ContactSyncResults
            result={result}
            addingUserId={addingUserId}
            requestedUserIds={requestedUserIds}
            invitingContactId={invitingContactId}
            onAdd={handleAdd}
            onInvite={handleInvite}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});
