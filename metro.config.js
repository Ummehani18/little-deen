// Learn more: https://docs.expo.dev/guides/customizing-metro/
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

/**
 * On Windows, watch the project with ONE recursive file watcher instead of one per folder.
 *
 * Metro's file map has a "native" watcher that uses Node's recursive `fs.watch`, but it turns it
 * on only for macOS. Everywhere else, without Watchman, it falls back to one watcher for every
 * folder, about 4,400 here even after the block list below. That kept the dev server close to
 * Windows' open-file limit, and when a phone downloaded the Android bundle Metro crashed with
 * "EMFILE: too many open files". Node supports recursive `fs.watch` on Windows, and the native
 * watcher's code is not macOS specific; only its `isSupported()` check is.
 *
 * Set LITTLE_DEEN_FALLBACK_WATCHER=1 to go back to Metro's default watcher.
 */
if (process.platform === 'win32' && process.env.LITTLE_DEEN_FALLBACK_WATCHER !== '1') {
  try {
    const metroPackage = require.resolve('@expo/metro/package.json');
    const watcherPath = require.resolve('metro-file-map/private/watchers/NativeWatcher', { paths: [metroPackage] });
    const NativeWatcher = require(watcherPath).default;
    if (NativeWatcher && typeof NativeWatcher.isSupported === 'function') {
      NativeWatcher.isSupported = () => true;
    }
  } catch (error) {
    console.warn(`[metro.config] Could not enable the single recursive watcher: ${error.message}`);
  }
}

const config = getDefaultConfig(__dirname);

/**
 * Keep Metro's file watcher within the operating system's file-handle limit.
 *
 * Without Watchman (the usual case on Windows), Metro watches every folder it crawls with its
 * own file handle. node_modules here has about 7,700 folders, which put the dev server at
 * about 8,300 open handles, right at Node's limit on Windows (about 8,192). Bundling a route
 * then failed with "EMFILE: too many open files" and the dev server crashed.
 *
 * These folders hold only native Android, iOS or C++ sources, build output or test fixtures.
 * Metro never bundles them: native code is compiled by Gradle and Xcode in EAS builds, which
 * do not use this list. JavaScript `build` folders of packages are deliberately not blocked.
 */
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const root = escape(path.resolve(__dirname));

const NATIVE_ONLY_IN_PACKAGES =
  /[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+[\\/](?:android|ios|apple|windows|macos|cpp|ReactAndroid|ReactCommon|local-maven-repo|Pods|jni|prebuilds)(?:[\\/].*)?$/;
const TEST_FIXTURES_IN_PACKAGES = /[\\/]node_modules[\\/].*[\\/](?:__tests__|__mocks__|__fixtures__)(?:[\\/].*)?$/;
/** react-native's own native, type-declaration and build-script folders. Its JavaScript (Libraries, src) stays. */
const REACT_NATIVE_NON_JS =
  /[\\/]node_modules[\\/]react-native[\\/](?:React|ReactApple|types_generated|types_DEPRECATED|scripts|sdks|gradle|third-party-podspecs)(?:[\\/].*)?$/;
/**
 * Tools that run only in Node on this computer (CLI, codegen, linting, tests). The app never
 * imports them, and Node's own `require` does not use this list, so the tools keep working.
 */
const NODE_ONLY_TOOLS =
  /[\\/]node_modules[\\/](?:@react-native[\\/](?:debugger-frontend|codegen|gradle-plugin)|resolve|playwright|playwright-core|typescript|eslint|eslint-[^\\/]+|@eslint|@eslint-community|@typescript-eslint|expo-modules-autolinking|flow-parser|metro-file-map)(?:[\\/].*)?$/;
/**
 * The Expo CLI's own code. Its nested node_modules stay visible: Metro bundles the web
 * server-rendering entry (@expo/router-server) from there.
 */
const EXPO_CLI_OWN_CODE = /[\\/]node_modules[\\/](?:.*[\\/])?@expo[\\/]cli[\\/](?!node_modules(?:[\\/]|$))[^\\/]+(?:[\\/].*)?$/;
const PROJECT_OUTPUT = new RegExp(`^${root}[\\\\/](?:\\.git|dist)(?:[\\\\/].*)?$`);

config.resolver.blockList = [
  ...[].concat(config.resolver.blockList ?? []),
  NATIVE_ONLY_IN_PACKAGES,
  TEST_FIXTURES_IN_PACKAGES,
  REACT_NATIVE_NON_JS,
  NODE_ONLY_TOOLS,
  EXPO_CLI_OWN_CODE,
  PROJECT_OUTPUT,
];

module.exports = config;
