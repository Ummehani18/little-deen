/**
 * Browser Google sign-in.
 *
 * react-native-nitro-auth publishes a separate browser build (its `browser`
 * export, `index.web.ts`). That build runs Google's OAuth popup flow in plain
 * JavaScript: it reads `googleWebClientId` from Expo config (set from
 * GOOGLE_WEB_CLIENT_ID in app.config.js) and uses `window.location.origin` as
 * the redirect URI. It never loads react-native-nitro-modules.
 *
 * The library is loaded with a dynamic import, so server rendering and the
 * initial web bundle do not evaluate it until a parent signs in or a saved
 * session is restored.
 */
import type { GoogleAuthAdapter } from './types';

type NitroAuthWebModule = typeof import('react-native-nitro-auth');

let loading: Promise<NitroAuthWebModule> | null = null;
let loaded: NitroAuthWebModule | null = null;

function loadWebAuth(): Promise<NitroAuthWebModule> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google sign-in can only run in the browser.'));
  }
  loading ??= import('react-native-nitro-auth').then((module) => {
    loaded = module;
    return module;
  });
  return loading;
}

export const googleAuthAdapter: GoogleAuthAdapter = {
  unavailableReason() {
    return null;
  },

  async signIn() {
    const { AuthService } = await loadWebAuth();
    return AuthService.loginAndGetUser('google', { forceAccountPicker: true });
  },

  async restore() {
    if (typeof window === 'undefined') return null;
    const { AuthService } = await loadWebAuth();
    await AuthService.silentRestore();
    return AuthService.currentUser ?? null;
  },

  signOut() {
    if (loaded) {
      loaded.AuthService.logout();
      return;
    }
    if (typeof window === 'undefined') return;
    void loadWebAuth().then(({ AuthService }) => AuthService.logout());
  },

  errorCode(error) {
    return loaded && error instanceof loaded.AuthError ? error.code : null;
  },
};
