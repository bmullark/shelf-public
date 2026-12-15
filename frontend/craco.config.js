const path = require('path');
const { getLoader, loaderByName } = require('@craco/craco');

// Workspace packages resolve to raw TypeScript under packages/*/src (no dist).
// CRA's babel-loader only transpiles frontend/src, so those imports must be
// explicitly added to its include list for the web build to compile them.
const pkgSrc = (name) => path.resolve(__dirname, `../packages/${name}/src`);

// Force a single copy of React/React-DOM (frontend's) everywhere. The workspace
// packages resolve React from the hoisted root node_modules, so without this the
// bundle/tests can load two Reacts → "Invalid hook call".
const reactAliases = {
  react: path.resolve(__dirname, 'node_modules/react'),
  'react-dom': path.resolve(__dirname, 'node_modules/react-dom'),
};

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      // 1. Allow imports from workspace package sources (outside frontend/src).
      const scopePluginIndex = webpackConfig.resolve.plugins.findIndex(
        (p) => p.constructor && p.constructor.name === 'ModuleScopePlugin'
      );
      if (scopePluginIndex !== -1) {
        webpackConfig.resolve.plugins.splice(scopePluginIndex, 1);
      }

      // 2. Add package sources to babel-loader's include so raw TS is transpiled.
      const { match } = getLoader(webpackConfig, loaderByName('babel-loader'));
      if (match) {
        const { include } = match.loader;
        match.loader.include = Array.isArray(include)
          ? [...include, pkgSrc('shared'), pkgSrc('theme')]
          : [include, pkgSrc('shared'), pkgSrc('theme')];
      }

      // 3. Deduplicate React across the workspace packages.
      webpackConfig.resolve.alias = {
        ...(webpackConfig.resolve.alias || {}),
        ...reactAliases,
      };

      return webpackConfig;
    },
  },
  jest: {
    configure: (jestConfig) => {
      // RTK 2.x pulls in ESM-only deps (e.g. @standard-schema/utils) that Jest
      // won't transform by default. Un-ignore them so babel-jest transpiles them.
      jestConfig.transformIgnorePatterns = [
        'node_modules/(?!(@standard-schema|@reduxjs/toolkit)/)',
        '^.+\\.module\\.(css|sass|scss)$',
      ];
      // Same single-React dedupe as webpack, for the test runtime. jsx-runtime
      // subpaths must be mapped too, else the theme package's JSX resolves the
      // hoisted React 19 runtime against React-DOM 18 → internals mismatch.
      jestConfig.moduleNameMapper = {
        ...(jestConfig.moduleNameMapper || {}),
        '^react$': reactAliases.react,
        '^react-dom$': reactAliases['react-dom'],
        '^react/jsx-runtime$': path.resolve(__dirname, 'node_modules/react/jsx-runtime'),
        '^react/jsx-dev-runtime$': path.resolve(__dirname, 'node_modules/react/jsx-dev-runtime'),
      };
      return jestConfig;
    },
  },
};
