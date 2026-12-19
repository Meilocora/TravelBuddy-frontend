module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // Replaces process.env.REACT_APP_* at build time with the values from
      // .env or the EAS environment. Without it they are undefined in the app.
      [
        'module:react-native-dotenv',
        {
          envName: 'APP_ENV',
          moduleName: '@env',
          path: '.env',
        },
      ],
      // react-native-worklets/plugin (Reanimated 4) is added by
      // babel-preset-expo itself, so it is not listed here again.
    ],
  };
};
