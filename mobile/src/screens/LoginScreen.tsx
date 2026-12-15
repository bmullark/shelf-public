import React, { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, Pressable } from 'react-native';
import { useTheme } from '@indy-kitty/theme';
import { Button, Input, Card } from '@indy-kitty/ui-primitives';
import { useAppDispatch } from '../store/hooks';
import { useLoginMutation, useRegisterPushTokenMutation, setCredentials, getApiBaseUrl } from '@indy-kitty/shared';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/AppNavigator';
import { registerForPush } from '../utils/pushNotifications';

type NavigationProp = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export const LoginScreen: React.FC = () => {
  const theme = useTheme();
  const dispatch = useAppDispatch();
  const navigation = useNavigation<NavigationProp>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [login, { isLoading, error }] = useLoginMutation();
  const [registerPushToken] = useRegisterPushTokenMutation();

  const handleLogin = async () => {
    try {
      const result = await login({ email, password, clientType: 'mobile' }).unwrap();
      dispatch(setCredentials(result));
      registerForPush(registerPushToken).catch((err) => console.error('Push registration failed:', err));
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[
        styles.container,
        {
          backgroundColor: theme.roles.surface,
        },
      ]}
    >
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          justifyContent: 'center',
          flex: 1,
        }}
      >
        <Text
          style={{
            fontSize: theme.typography.fontSize['2xl'],
            fontFamily: theme.typography.fontFamily.bold,
            color: theme.roles.text,
            marginBottom: theme.spacing['3xl'],
            textAlign: 'center',
          }}
        >
          Shelf
        </Text>

        <Card variant="elevated">
          <Input
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="Enter your email"
            autoCapitalize="none"
            keyboardType="email-address"
            containerStyle={{ marginBottom: theme.spacing.lg }}
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry={true}
            containerStyle={{ marginBottom: theme.spacing.xl }}
          />

          {error && (
            <View
              style={{
                backgroundColor: theme.roles.surface,
                borderRadius: theme.borderRadius.sm,
                padding: theme.spacing.md,
                marginBottom: theme.spacing.lg,
              }}
            >
              <Text
                style={{
                  color: theme.roles.danger,
                  fontSize: theme.typography.fontSize.sm,
                  fontFamily: theme.typography.fontFamily.semibold,
                  marginBottom: theme.spacing.xs,
                }}
              >
                {'status' in error
                  ? `Error ${error.status}`
                  : 'Network error'}
              </Text>
              <Text
                style={{
                  color: theme.roles.textMuted,
                  fontSize: theme.typography.fontSize.xs,
                  fontFamily: theme.typography.fontFamily.mono ?? undefined,
                }}
                selectable
              >
                {'data' in error && error.data
                  ? JSON.stringify(error.data, null, 2)
                  : 'error' in error
                  ? String((error as { error: unknown }).error)
                  : 'Unknown error'}
              </Text>
            </View>
          )}

          {/* Dev builds only: which API this build talks to (UX audit M1) */}
          {__DEV__ && (
            <Text
              style={{
                color: theme.roles.textMuted,
                fontSize: theme.typography.fontSize.xs,
                textAlign: 'center',
                marginBottom: theme.spacing.lg,
                opacity: 0.5,
              }}
              selectable
            >
              {getApiBaseUrl()}
            </Text>
          )}

          <Button
            onPress={handleLogin}
            loading={isLoading}
            disabled={!email || !password}
            fullWidth
          >
            Login
          </Button>

          <Pressable
            onPress={() => navigation.navigate('Signup')}
            style={{ marginTop: theme.spacing.lg }}
          >
            <Text
              style={{
                fontSize: theme.typography.fontSize.sm,
                color: theme.roles.textMuted,
                textAlign: 'center',
              }}
            >
              Don&apos;t have an account?{' '}
              <Text
                style={{
                  color: theme.roles.accentText,
                  fontFamily: theme.typography.fontFamily.semibold,
                }}
              >
                Sign up
              </Text>
            </Text>
          </Pressable>
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
