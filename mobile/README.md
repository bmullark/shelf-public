# Shelf Mobile

React Native mobile app built with Expo.

## Features

- Shared codebase with web app using monorepo structure
- Shared API layer (RTK Query)
- Shared state management (Redux)
- Shared design system and UI primitives
- Native mobile experience with React Native

## Prerequisites

- Node.js 18+
- npm 7+ (for workspaces support)
- Expo Go app on your phone (for testing)
- For iOS: Xcode and CocoaPods
- For Android: Android Studio

## Installation

From the root of the monorepo:

```bash
# Install all dependencies
npm install
```

## Running the App

```bash
# Start the Expo dev server
npm run mobile:start

# Run on iOS simulator
npm run mobile:ios

# Run on Android emulator
npm run mobile:android
```

## Project Structure

```
mobile/
├── App.tsx                 # Root component
├── src/
│   ├── app/
│   │   ├── store.ts       # Redux store configuration
│   │   └── hooks.ts       # Typed Redux hooks
│   ├── navigation/
│   │   └── AppNavigator.tsx  # Navigation setup
│   ├── screens/
│   │   ├── HomeScreen.tsx
│   │   └── LoginScreen.tsx
│   └── storage/
│       └── asyncStorageAdapter.ts  # AsyncStorage adapter
```

## Shared Packages

This app uses the following shared packages:

- `@indy-kitty/theme` - Design tokens and theme provider
- `@indy-kitty/shared` - API layer, state management, and types
- `@indy-kitty/ui-primitives` - React Native UI components

## Development

### Adding New Screens

1. Create a new screen component in `src/screens/`
2. Add the route to `AppNavigator.tsx`
3. Use shared components from `@indy-kitty/ui-primitives`

### Using Shared Components

```typescript
import { Button, Input, Card } from '@indy-kitty/ui-primitives';
import { useTheme } from '@indy-kitty/theme';

const MyScreen = () => {
  const theme = useTheme();

  return (
    <Card>
      <Button onPress={() => {}}>Click Me</Button>
    </Card>
  );
};
```

### API Calls

Use the shared RTK Query hooks:

```typescript
import { useGetDailyPlansQuery, useCreateTaskMutation } from '@indy-kitty/shared';

const MyComponent = () => {
  const { data, isLoading } = useGetDailyPlansQuery();
  const [createTask] = useCreateTaskMutation();

  // ...
};
```

## Building for Production

```bash
# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

Note: You'll need to setup EAS (Expo Application Services) for production builds.

## Troubleshooting

### Metro bundler issues

```bash
# Clear Metro cache
npx expo start --clear
```

### Module resolution issues

```bash
# Clear all caches and reinstall
rm -rf node_modules package-lock.json
npm install
```
