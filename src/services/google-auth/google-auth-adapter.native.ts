/**
 * Android/iOS Google sign-in, backed by react-native-nitro-auth's native module.
 *
 * The library is required lazily so that a client without the native module
 * (Expo Go, or a development build made before the module was added) shows a
 * clear message instead of crashing the whole app at startup.
 */
import { isRunningInExpoGo } from 'expo';

import type { GoogleAuthAdapter } from './types';

type NitroAuthModule = typeof import('react-native-nitro-auth');

const EXPO_GO_MESSAGE =
  'Google sign-in needs the Little Deen development build. Expo Go cannot load it. Demo mode still works here.';
const MISSING_MODULE_MESSAGE =
  'Google sign-in is not available in this build of the app. Install the latest Little Deen development build.';

let loaded: NitroAuthModule | null = null;
let loadFailed = false;

function loadNitroAuth(): NitroAuthModule | null {
  if (loaded) return loaded;
  if (loadFailed || isRunningInExpoGo()) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('react-native-nitro-auth') as NitroAuthModule;
    return loaded;
  } catch (error) {
    loadFailed = true;
    console.warn('Native Google sign-in module could not be loaded.', error);
    return null;
  }
}

function requireNitroAuth(): NitroAuthModule {
  const nitroAuth = loadNitroAuth();
  if (!nitroAuth) {
    throw new Error(isRunningInExpoGo() ? EXPO_GO_MESSAGE : MISSING_MODULE_MESSAGE);
  }
  return nitroAuth;
}

export const googleAuthAdapter: GoogleAuthAdapter = {
  unavailableReason() {
    if (isRunningInExpoGo()) return EXPO_GO_MESSAGE;
    return loadNitroAuth() ? null : MISSING_MODULE_MESSAGE;
  },

  async signIn() {
    const { AuthService } = requireNitroAuth();
    return AuthService.loginAndGetUser('google', { forceAccountPicker: true });
  },

  async restore() {
    const nitroAuth = loadNitroAuth();
    if (!nitroAuth) return null;
    await nitroAuth.AuthService.silentRestore();
    return nitroAuth.AuthService.currentUser ?? null;
  },

  async signOut() {
    loadNitroAuth()?.AuthService.logout();
  },

  errorCode(error) {
    const nitroAuth = loaded;
    return nitroAuth && error instanceof nitroAuth.AuthError ? error.code : null;
  },
};
