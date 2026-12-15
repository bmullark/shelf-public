const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');
const fs = require('fs');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

const config = getDefaultConfig(projectRoot);

// Watch all files in the monorepo
config.watchFolders = [workspaceRoot];

// Let Metro know where to resolve packages
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];

// Blacklist/block list to prevent Metro from traversing certain directories
config.resolver.blockList = [
  // Prevent Metro from going into package node_modules
  /packages\/.*\/node_modules\/.*/,
  // Prevent issues with frontend and backend node_modules
  /frontend\/node_modules\/.*/,
  /backend\/node_modules\/.*/,
];



module.exports = config;
