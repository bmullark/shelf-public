// Workspace packages ship raw TypeScript and are symlinked into node_modules,
// so lucide-react-native and @indy-kitty/* must be transformed, not ignored.
// The Redux family (immer, react-redux, redux, reselect, redux-thunk) resolves
// to its ESM `legacy-esm` build under the react-native export condition (used by
// jest-expo), so those must be transformed rather than ignored.
module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    '/node_modules/(?!(.pnpm|react-native|@react-native|@react-native-community|expo|@expo|@expo-google-fonts|react-navigation|@react-navigation|@sentry/react-native|native-base|lucide-react-native|immer|react-redux|redux|reselect|redux-thunk|@reduxjs/toolkit|@indy-kitty))',
    '/node_modules/react-native-reanimated/plugin/',
  ],
};
