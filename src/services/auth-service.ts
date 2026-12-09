import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { googleAuthAdapter } from '@/services/google-auth/google-auth-adapter';
import type { GoogleAccount } from '@/services/google-auth/types';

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

function createIdentity(user: GoogleAccount): GoogleParentIdentity {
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
  const code = googleAuthAdapter.errorCode(error);
  if (code === null) {
    return error instanceof Error ? error.message : 'Google sign-in could not be completed.';
  }

  switch (code) {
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
  googleConfigured(): boolean {
    return isGoogleConfigured() && googleAuthAdapter.unavailableReason() === null;
  },

  googleConfigurationMessage(): string {
    const unavailableReason = googleAuthAdapter.unavailableReason();
    if (unavailableReason) return unavailableReason;
    if (isGoogleConfigured()) return '';
    const clientIdName = Platform.OS === 'ios' ? 'GOOGLE_IOS_CLIENT_ID' : 'GOOGLE_WEB_CLIENT_ID';
    return `Google sign-in is not configured yet. Set ${clientIdName} as an environment variable (for example in a local .env file or your EAS environment), then restart the dev server with "npx expo start --clear".`;
  },

  async signInWithGoogle(): Promise<GoogleParentIdentity> {
    if (!this.googleConfigured()) {
      throw new Error(this.googleConfigurationMessage());
    }

    let user: GoogleAccount;
    try {
      user = await googleAuthAdapter.signIn();
    } catch (error) {
      throw new Error(authErrorMessage(error));
    }
    return createIdentity(user);
  },

  async restoreGoogleSession(): Promise<GoogleParentIdentity | null> {
    if (!this.googleConfigured()) return null;

    try {
      const user = await googleAuthAdapter.restore();
      return user ? createIdentity(user) : null;
    } catch (error) {
      const code = googleAuthAdapter.errorCode(error);
      if (code === 'interaction_required' || code === 'not_signed_in') {
        await googleAuthAdapter.signOut();
        return null;
      }
      throw new Error(authErrorMessage(error));
    }
  },

  async signOutGoogle(): Promise<void> {
    try {
      await googleAuthAdapter.signOut();
    } catch {
      throw new Error('Google sign-out could not be completed. You are still signed in.');
    }
  },
};
