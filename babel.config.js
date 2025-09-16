module.exports = function(api) {
  const isWeb = api.caller && api.caller(caller => caller && caller.target === 'web');

  api.cache.using(() => isWeb);

  if (isWeb) {
    return {
      presets: [
        '@babel/preset-react',
        ['@babel/preset-env', { targets: 'defaults' }],
        '@babel/preset-typescript'
      ],
      plugins: [
        ['@babel/plugin-transform-class-properties', { loose: true }],
        ['@babel/plugin-transform-private-methods', { loose: true }],
        ['@babel/plugin-transform-private-property-in-object', { loose: true }]
      ]
    };
  }

  return {
    presets: ['module:@react-native/babel-preset'],
  };
};
