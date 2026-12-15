import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { Provider } from 'react-redux';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { androidFontFallback, ThemeController, useTheme } from '@indy-kitty/theme';
import { setStorageAdapter, loadInitialAuthState } from '@indy-kitty/shared';
import { useFonts } from 'expo-font';
import { store } from './src/store/store';
import { asyncStorageAdapter } from './src/storage/asyncStorageAdapter';
import { themeStorage } from './src/storage/themeStorage';
import { AppNavigator } from './src/navigation/AppNavigator';
import { NoteFormProvider } from './src/components/notes';
import { DialogHost } from '@indy-kitty/ui-primitives';

// Initialize storage adapter
setStorageAdapter(asyncStorageAdapter);

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function AppContent() {
  const theme = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [fontsLoaded] = useFonts({
    'Orbitron-Regular': require('./assets/fonts/Orbitron-Regular.ttf'),
    'Orbitron-Medium': require('./assets/fonts/Orbitron-Medium.ttf'),
    'Orbitron-SemiBold': require('./assets/fonts/Orbitron-SemiBold.ttf'),
    'Orbitron-Bold': require('./assets/fonts/Orbitron-Bold.ttf'),
    'Orbitron-ExtraBold': require('./assets/fonts/Orbitron-ExtraBold.ttf'),
    'Orbitron-Black': require('./assets/fonts/Orbitron-Black.ttf'),
  });

  useEffect(() => {
    // Load persisted auth state on app startup
    store.dispatch(loadInitialAuthState()).finally(() => {
      setIsReady(true);
    });
  }, []);

  if (!isReady || !fontsLoaded) {
    // Show loading screen while checking authentication and loading fonts
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.roles.bg }]}>
        <ActivityIndicator size="large" color={theme.roles.accent} />
        <Text style={[styles.loadingText, { color: theme.roles.textMuted }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.meta.mode === 'dark' ? 'light' : 'dark'} />
      <NoteFormProvider>
        <AppNavigator />
      </NoteFormProvider>
      <DialogHost />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Provider store={store}>
        <ThemeController
          storage={themeStorage}
          adapt={Platform.OS === 'android' ? androidFontFallback : undefined}
        >
          <AppContent />
        </ThemeController>
      </Provider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
});
