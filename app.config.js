const googleWebClientId = process.env.GOOGLE_WEB_CLIENT_ID;
const googleIosClientId = process.env.GOOGLE_IOS_CLIENT_ID;

module.exports = ({ config }) => {
  const plugins = (config.plugins ?? []).filter(
    (plugin) => (Array.isArray(plugin) ? plugin[0] : plugin) !== 'react-native-nitro-auth',
  );

  return {
    ...config,
    plugins: [
      ...plugins,
      [
        'react-native-nitro-auth',
        {
          ios: {
            ...(googleIosClientId ? { googleClientId: googleIosClientId } : {}),
          },
          android: {
            ...(googleWebClientId ? { googleClientId: googleWebClientId } : {}),
          },
        },
      ],
    ],
    extra: {
      ...config.extra,
      ...(googleWebClientId ? { googleWebClientId } : {}),
      googleWebAuthConfigured: Boolean(googleWebClientId),
      googleIosAuthConfigured: Boolean(googleIosClientId),
      googleAndroidAuthConfigured: Boolean(googleWebClientId),
      nitroAuthWebStorage: 'local',
      nitroAuthPersistTokensOnWeb: true,
      nitroAuthPersistProfileOnWeb: true,
    },
  };
};
