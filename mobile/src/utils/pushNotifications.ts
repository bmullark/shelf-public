import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { useRegisterPushTokenMutation, useUnregisterPushTokenMutation } from '@indy-kitty/shared';

export async function registerForPush(
  register: ReturnType<typeof useRegisterPushTokenMutation>[0]
): Promise<void> {
  if (!Device.isDevice) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const { status: existing } = await Notifications.getPermissionsAsync();
  let status = existing;
  if (existing !== 'granted') {
    const result = await Notifications.requestPermissionsAsync();
    status = result.status;
  }
  if (status !== 'granted') return;

  const projectId = Constants.expoConfig?.extra?.eas?.projectId;
  if (!projectId) throw new Error('EAS projectId not found in app config');

  const tokenResult = await Notifications.getExpoPushTokenAsync({ projectId });
  await register({ token: tokenResult.data, platform: Platform.OS }).unwrap();
}

/**
 * Stop this device getting the signed-in account's notifications. Call before
 * the logout request, while the session is still valid. Never throws: logout
 * must go ahead even if this fails.
 */
export async function unregisterFromPush(
  unregister: ReturnType<typeof useUnregisterPushTokenMutation>[0]
): Promise<void> {
  try {
    if (!Device.isDevice) return;
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    if (!projectId) return;
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await unregister({ token: data }).unwrap();
  } catch {
    // best effort
  }
}
