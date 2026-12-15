import Constants from 'expo-constants';
import { devApiUrl } from '../utils/devApiUrl';

// Dev: follows the Mac Metro is running on (see devApiUrl); set EXPO_PUBLIC_API_URL to override.
// Preview / Production: EXPO_PUBLIC_ENV=production is set in eas.json and uses the server.
const dev = devApiUrl(Constants.expoConfig?.hostUri, process.env.EXPO_PUBLIC_API_URL);
const prod = 'https://api.mullark.ie/api';

export const config = {
  API_URL: process.env.EXPO_PUBLIC_ENV === 'production' ? prod : dev,
};
