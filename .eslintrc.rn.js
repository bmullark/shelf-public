// Shared ESLint config for every React Native workspace (mobile + packages/*).
// Single source of truth for the design-system guardrails. Each RN workspace
// has a thin .eslintrc.js that extends this file.
//
// no-color-literals is the anti-drift guardrail: it flags raw colour values in
// style objects so they get replaced with @indy-kitty/theme tokens. It runs as
// "warn" during the migration (Phases 0-3) and is ratcheted to "error" once the
// screen sweep removes the legacy palette (exit-criterion of Phase 3).
module.exports = {
  env: { es2021: true, node: true, jest: true },
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaFeatures: { jsx: true },
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['react', 'react-hooks', 'react-native', '@typescript-eslint'],
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
    'plugin:@typescript-eslint/recommended',
    'prettier',
  ],
  settings: { react: { version: 'detect' } },
  rules: {
    'react/react-in-jsx-scope': 'off',
    'react/prop-types': 'off',
    '@typescript-eslint/explicit-function-return-type': 'off',
    '@typescript-eslint/explicit-module-boundary-types': 'off',
    '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    'react-native/no-color-literals': 'warn',
    'react-native/no-unused-styles': 'warn',
    'react-native/no-inline-styles': 'off',
  },
};
