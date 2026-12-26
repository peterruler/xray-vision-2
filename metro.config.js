// Metro configuration for Expo SDK 58.
// https://docs.expo.dev/versions/v58.0.0/guides/metro-config/
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The MoveNet model weights are bundled as a .bin asset and loaded via
// bundleResourceIO() from @tensorflow/tfjs-react-native. Metro only knows
// asset extensions by default, so we register "bin" here.
config.resolver.assetExts.push('bin');

module.exports = config;
