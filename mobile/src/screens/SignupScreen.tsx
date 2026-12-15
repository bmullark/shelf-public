import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useTheme } from '@indy-kitty/theme';
import { useRegisterMutation, useRegisterPushTokenMutation, setCredentials } from '@indy-kitty/shared';
import { useAppDispatch } from '../store/hooks';
import { registerForPush } from '../utils/pushNotifications';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Signup'>;

export const SignupScreen = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp<RootStackParamList, 'Signup'>>();
  const inviteToken = route.params?.inviteToken;
  const dispatch = useAppDispatch();
  const [register, { isLoading }] = useRegisterMutation();
  const [registerPushToken] = useRegisterPushTokenMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLocalError(null);

    if (!name.trim()) {
      setLocalError('Name is required');
      return;
    }

    if (!email.trim()) {
      setLocalError('Email is required');
      return;
    }

    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }

    try {
      const response = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        clientType: 'mobile',
        inviteToken,
      }).unwrap();
      dispatch(setCredentials(response));
      registerForPush(registerPushToken).catch(() => {});
    } catch (err) {
      const error = err as { data?: { error?: string } };
      const errorMessage = error.data?.error || 'Registration failed';
      setLocalError(errorMessage);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.roles.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          padding: theme.spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            padding: theme.spacing.xl,
            backgroundColor: theme.roles.bg,
            borderRadius: theme.borderRadius.lg,
            ...theme.shadows.md,
          }}
        >
          <Text
            style={{
              fontSize: theme.typography.fontSize['2xl'],
              fontFamily: theme.typography.fontFamily.bold,
              color: theme.roles.text,
              textAlign: 'center',
              marginBottom: theme.spacing.xl,
            }}
          >
            Sign Up
          </Text>

          {localError && (
            <View
              style={{
                padding: theme.spacing.md,
                backgroundColor: theme.roles.danger + '20',
                borderRadius: theme.borderRadius.md,
                marginBottom: theme.spacing.lg,
              }}
            >
              <Text style={{ color: theme.roles.danger, fontSize: theme.typography.fontSize.sm }}>
                {localError}
              </Text>
            </View>
          )}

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
              onChangeText={setName}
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
              onChangeText={setEmail}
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
              Phone (optional)
            </Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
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

          {/* Password */}
          <View style={{ marginBottom: theme.spacing.lg }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Password
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password (min 8 characters)"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="password-new"
              secureTextEntry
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

          {/* Confirm Password */}
          <View style={{ marginBottom: theme.spacing.xl }}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                fontFamily: theme.typography.fontFamily.semibold,
                color: theme.roles.text,
                marginBottom: theme.spacing.xs,
              }}
            >
              Confirm Password
            </Text>
            <TextInput
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Confirm your password"
              placeholderTextColor={theme.roles.textMuted}
              autoComplete="password-new"
              secureTextEntry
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

          {/* Submit Button */}
          <Pressable
            onPress={handleSubmit}
            disabled={isLoading}
            style={{
              paddingVertical: theme.spacing.md,
              backgroundColor: isLoading ? theme.colors.neutral[300] : theme.roles.accent,
              borderRadius: theme.borderRadius.md,
              alignItems: 'center',
              marginBottom: theme.spacing.lg,
            }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={theme.roles.textOnAccent} />
            ) : (
              <Text
                style={{
                  fontSize: theme.typography.fontSize.base,
                  fontFamily: theme.typography.fontFamily.semibold,
                  color: theme.roles.textOnAccent,
                }}
              >
                Sign Up
              </Text>
            )}
          </Pressable>

          {/* Login Link */}
          <Pressable onPress={() => navigation.navigate('Login' as never)}>
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textMuted,
                textAlign: 'center',
              }}
            >
              Already have an account?{' '}
              <Text
                style={{
                  color: theme.roles.accentText,
                  fontFamily: theme.typography.fontFamily.semibold,
                }}
              >
                Login
              </Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
