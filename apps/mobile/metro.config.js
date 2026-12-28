const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Permite importar @mariposa/design-tokens e @mariposa/shared direto do monorepo
config.watchFolders = [path.resolve(workspaceRoot, 'packages')];
config.resolver.extraNodeModules = {
  '@mariposa/design-tokens': path.resolve(workspaceRoot, 'packages/design-tokens/src'),
  '@mariposa/shared': path.resolve(workspaceRoot, 'packages/shared/src'),
};
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
];

module.exports = config;
