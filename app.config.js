const fs = require('fs');
const path = require('path');

const appJson = require('./app.json');

function readGoogleServicesApiKey() {
  try {
    const googleServicesPath = path.join(__dirname, 'google-services.json');
    const googleServices = JSON.parse(fs.readFileSync(googleServicesPath, 'utf8'));
    return googleServices?.client?.[0]?.api_key?.[0]?.current_key;
  } catch {
    return undefined;
  }
}

module.exports = ({ config }) => {
  const googleMapsApiKey =
    process.env.GOOGLE_MAPS_API_KEY ||
    process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ||
    readGoogleServicesApiKey();

  const baseConfig = config || appJson.expo;

  return {
    ...baseConfig,
    android: {
      ...baseConfig.android,
      config: {
        ...(baseConfig.android?.config || {}),
        ...(googleMapsApiKey
          ? {
              googleMaps: {
                apiKey: googleMapsApiKey,
              },
            }
          : {}),
      },
    },
  };
};
