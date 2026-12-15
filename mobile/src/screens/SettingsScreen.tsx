import React, { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { showDialog } from '@indy-kitty/ui-primitives';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import {
  useGetProfileQuery,
  useUpdateProfileMutation,
} from '@indy-kitty/shared';
import { ChevronLeft, Save, Bell, ChevronRight, Users } from 'lucide-react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { AppearanceSection } from '../components/settings/AppearanceSection';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Settings'>;

export const SettingsScreen = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp>();
  const { data, isLoading } = useGetProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateProfileMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [image_url, setImageUrl] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (data?.user) {
      setName(data.user.name || '');
      setEmail(data.user.email || '');
      setPhone(data.user.phone || '');
      setImageUrl(data.user.image_url || '');
    }
  }, [data]);

  const handleFieldChange = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setHasChanges(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showDialog('Error', 'Name is required');
      return;
    }

    if (!email.trim()) {
      showDialog('Error', 'Email is required');
      return;
    }

    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        image_url: image_url.trim() || undefined,
      }).unwrap();
      setHasChanges(false);
      showDialog('Success', 'Profile updated successfully');
    } catch (err) {
      console.error('Failed to update profile:', err);
      showDialog('Error', 'Failed to update profile');
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: theme.roles.surface }]}>
        <ActivityIndicator size="large" color={theme.roles.accentText} />
        <Text style={{ fontSize: theme.typography.fontSize.base, color: theme.roles.textMuted }}>
          Loading...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.roles.bg }]}>
      {/* Header */}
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
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text
            style={{
              fontSize: theme.typography.fontSize['2xl'],
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
            }}
          >
            Settings
          </Text>
          {hasChanges && (
            <Pressable
              onPress={handleSave}
              disabled={isUpdating}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.xs,
                paddingVertical: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                backgroundColor: theme.roles.accent,
                borderRadius: theme.borderRadius.md,
              }}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
              ) : (
                <>
                  <Save size={16} color={theme.roles.textOnAccent} />
                  <Text
                    style={{
                      fontSize: theme.typography.fontSize.sm,
                      fontFamily: theme.typography.fontFamily.semibold,
                      color: theme.roles.textOnAccent,
                    }}
                  >
                    Save
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: theme.spacing.lg }}>
        <View
          style={{
            padding: theme.spacing.lg,
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize.lg,
              fontFamily: theme.typography.fontFamily.semibold,
              color: theme.roles.text,
              marginBottom: theme.spacing.lg,
            }}
          >
            Profile Information
          </Text>

          {/* Name */}
          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Name
            </Text>
            <TextInput
              value={name}
              onChangeText={handleFieldChange(setName)}
              placeholder="Enter your name"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="name"
              autoCapitalize="words"
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.text,
              }}
            />
          </View>

          {/* Email */}
          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Email
            </Text>
            <TextInput
              value={email}
              onChangeText={handleFieldChange(setEmail)}
              placeholder="Enter your email"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="email"
              autoCapitalize="none"
              keyboardType="email-address"
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.text,
              }}
            />
          </View>

          {/* Phone */}
          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Phone
            </Text>
            <TextInput
              value={phone}
              onChangeText={handleFieldChange(setPhone)}
              placeholder="Enter your phone number"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="tel"
              keyboardType="phone-pad"
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.text,
              }}
            />
          </View>

          {/* Image URL */}
          <View>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Profile Image URL
            </Text>
            <TextInput
              value={image_url}
              onChangeText={handleFieldChange(setImageUrl)}
              placeholder="Enter image URL (optional)"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="off"
              autoCapitalize="none"
              keyboardType="url"
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.shape.borderWidth,
                borderColor: theme.roles.borderStrong,
                fontSize: theme.typography.fontSize.base,
                color: theme.roles.text,
              }}
            />
          </View>
        </View>

        {/* Contacts */}
        <Pressable
          onPress={() => navigation.navigate('Contacts')}
          style={{
            marginTop: theme.spacing.lg,
            padding: theme.spacing.lg,
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Users size={20} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              Contacts
            </Text>
          </View>
          <ChevronRight size={20} color={theme.roles.textMuted} />
        </Pressable>

        {/* Notifications */}
        <Pressable
          onPress={() => navigation.navigate('NotificationSettings')}
          style={{
            marginTop: theme.spacing.md,
            padding: theme.spacing.lg,
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm }}>
            <Bell size={20} color={theme.roles.accentText} />
            <Text
              style={{
                fontSize: theme.typography.fontSize.base,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
              }}
            >
              Notifications
            </Text>
          </View>
          <ChevronRight size={20} color={theme.roles.textMuted} />
        </Pressable>

        <AppearanceSection />

        {/* Save Button (also at bottom) */}
        {hasChanges && (
          <Pressable
            onPress={handleSave}
            disabled={isUpdating}
            style={{
              marginTop: theme.spacing.lg,
              paddingVertical: theme.spacing.md,
              backgroundColor: isUpdating ? theme.colors.neutral[300] : theme.roles.accent,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
            }}
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
            ) : (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Save Changes
              </Text>
            )}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
});
