const {
  shareAll,
  withModuleFederationPlugin,
} = require('@angular-architects/module-federation/webpack');

module.exports = withModuleFederationPlugin({
  sharedMappings: [],
  name: 'account',
  exposes: {
    './Component': './projects/account/src/app/app.ts',
  },

  remotes: {
    shell: 'http://localhost:4200/remoteEntry.js',
    product: 'http://localhost:4201/remoteEntry.js',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
    'shared-ui': { singleton: true, requiredVersion: false },
  },
});

module.exports.resolve.alias['shared-ui'] = require('node:path').resolve(
  __dirname,
  '../../dist/shared-ui',
);
