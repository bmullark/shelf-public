import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { TicketContext } from '@indy-kitty/shared';

/** What the app attaches to a bug report: platform, version, the screen it came from, OS. */
export const mobileTicketContext = (screen: string | undefined): TicketContext => ({
  platform: Platform.OS === 'ios' ? 'ios' : 'android',
  appVersion: Constants.expoConfig?.version,
  screen,
  device: `${Platform.OS} ${Platform.Version}`,
});
