import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { AuthError, AuthService, type AuthUser } from 'react-native-nitro-auth';

export type GoogleParentIdentity = {
  parentId: string;
  email?: string;
  displayName?: string;
};

type PublicAuthConfig = {
  googleWebClientId?: unknown;
  googleWebAuthConfigured?: unknown;
  googleIosAuthConfigured?: unknown;
  googleAndroidAuthConfigured?: unknown;
};

function getPublicAuthConfig(): PublicAuthConfig {
  return (Constants.expoConfig?.extra ?? {}) as PublicAuthConfig;
}

function isGoogleConfigured(): boolean {
  const config = getPublicAuthConfig();
  if (Platform.OS === 'ios') return config.googleIosAuthConfigured === true;
  if (Platform.OS === 'android') return config.googleAndroidAuthConfigured === true;
  return config.googleWebAuthConfigured === true && typeof config.googleWebClientId === 'string';
}

function createIdentity(user: AuthUser): GoogleParentIdentity {
  if (user.provider !== 'google' || !user.userId) {
    throw new Error('Google did not return a stable account ID. No family profile was opened.');
  }

  return {
    parentId: user.userId,
    ...(user.email ? { email: user.email } : {}),
    ...(user.name ? { displayName: user.name } : {}),
  };
}

function authErrorMessage(error: unknown): string {
  if (!(error instanceof AuthError)) {
    return error instanceof Error ? error.message : 'Google sign-in could not be completed.';
  }

  switch (error.code) {
    case 'cancelled':
      return 'Google sign-in was cancelled. No account was changed.';
    case 'popup_blocked':
      return 'The browser blocked the Google sign-in window. Allow popups and try again.';
    case 'network_error':
      return 'The network interrupted Google sign-in. Check your connection and try again.';
    case 'configuration_error':
      return 'Google sign-in is not configured. Add the required Google OAuth client IDs.';
    case 'interaction_required':
    case 'not_signed_in':
      return 'Your Google session has expired. Sign in again to continue.';
    default:
      return 'Google sign-in could not be completed. No account was changed.';
  }
}

export const authService = {
  googleConfigured: isGoogleConfigured,

  googleConfigurationMessage(): string {
    if (isGoogleConfigured()) return '';
    const clientIdName = Platform.OS === 'ios' ? 'GOOGLE_IOS_CLIENT_ID' : 'GOOGLE_WEB_CLIENT_ID';
    return `Google sign-in is not configured yet. Add ${clientIdName} in Replit environment variables.`;
  },

  async signInWithGoogle(): Promise<GoogleParentIdentity> {
    if (!isGoogleConfigured()) {
      throw new Error(this.googleConfigurationMessage());
    }

    try {
      const user = await AuthService.loginAndGetUser('google', {
        forceAccountPicker: true,
      });
      return createIdentity(user);
    } catch (error) {
      throw new Error(authErrorMessage(error));
    }
  },

  async restoreGoogleSession(): Promise<GoogleParentIdentity | null> {
    if (!isGoogleConfigured()) return null;

    try {
      await AuthService.silentRestore();
      const user = AuthService.currentUser;
      return user ? createIdentity(user) : null;
    } catch (error) {
      if (
        error instanceof AuthError &&
        (error.code === 'interaction_required' || error.code === 'not_signed_in')
      ) {
        AuthService.logout();
        return null;
      }
      throw new Error(authErrorMessage(error));
    }
  },

  signOutGoogle(): void {
    AuthService.logout();
  },
};
