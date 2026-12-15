import { ExpoConfig, ConfigContext } from 'expo/config';

const IS_DEV = process.env.EXPO_PUBLIC_ENV === 'development';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_DEV ? 'Shelf (Dev)' : 'Shelf',
  slug: 'shelf',
  version: '1.0.0',
  // Deep-link scheme for invite links: shelf://invite/<token>.
  // (Universal/App Links over https require hosted AASA + assetlinks — a follow-up.)
  scheme: 'shelf',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#ffffff',
  },
  ios: {
    supportsTablet: true,
    bundleIdentifier: IS_DEV ? 'com.mullarkey.shelf.dev' : 'com.mullarkey.shelf',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      // Keeps the workout/round timer clock and its bells alive while the user
      // is in another app (e.g. changing music).
      UIBackgroundModes: ['audio'],
    },
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#ffffff',
    },
    package: IS_DEV ? 'com.mullarkey.shelf.dev' : 'com.mullarkey.shelf',
    googleServicesFile: './google-services.json',
    // Backgrounded timer bells are scheduled as alarms; exact alarms keep them on the beat.
    permissions: ['android.permission.SCHEDULE_EXACT_ALARM'],
  },
  web: {
    favicon: './assets/favicon.png',
  },
  extra: {
    eas: {
      projectId: '97e3e475-b4e1-40f8-a28a-599ded53d848',
    },
  },
  plugins: [
    'expo-dev-client',
    'expo-font',
    [
      'expo-contacts',
      {
        contactsPermission: 'Allow Shelf to access your contacts to find friends already using the app and invite others.',
      },
    ],
    [
      'expo-notifications',
      {
        icon: './assets/icon.png',
        color: '#ffffff',
        sounds: [
          './assets/sounds/beep.wav',
          './assets/sounds/round_bell.wav',
          './assets/sounds/round_end.wav',
          './assets/sounds/warning.wav',
        ],
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ],
});
