// Adds the Google Maps key for release builds (Expo Go has its own). Set GOOGLE_MAPS_API_KEY as an EAS secret.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...config.plugins,
    ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY ?? '' }],
  ],
});
