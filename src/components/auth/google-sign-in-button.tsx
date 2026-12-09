import type { StyleProp, ViewStyle } from 'react-native';

import { PrimaryButton } from '@/components/design/primary-button';
import { googleAuthAdapter } from '@/services/google-auth/google-auth-adapter';

type OfficialButtonModule = typeof import('react-native-nitro-auth/official-buttons');

type GoogleSignInButtonProps = {
  disabled: boolean;
  loading: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

/**
 * Loads Google's official button artwork only when the sign-in library can run
 * on this platform. On native, the button module pulls in the native auth
 * module, so it must not be imported in clients that lack it (such as Expo Go).
 */
function loadOfficialButton(): OfficialButtonModule['OfficialSocialButton'] | null {
  if (googleAuthAdapter.unavailableReason() !== null) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('react-native-nitro-auth/official-buttons') as OfficialButtonModule;
    return module.OfficialSocialButton;
  } catch (error) {
    console.warn('Google sign-in button could not be loaded.', error);
    return null;
  }
}

// Resolved once when the sign-in screen's module loads, never during render.
const OfficialSocialButton = loadOfficialButton();

export function GoogleSignInButton({ disabled, loading, onPress, style }: GoogleSignInButtonProps) {
  if (!OfficialSocialButton) {
    // Sign-in cannot run here; show a disabled button. The screen explains why.
    return (
      <PrimaryButton
        disabled
        onPress={onPress}
        accessibilityLabel="Sign in with Google (unavailable)"
        style={style}>
        Sign in with Google
      </PrimaryButton>
    );
  }

  return (
    <OfficialSocialButton
      provider="google"
      appearance="light"
      shape="rectangular"
      disabled={disabled}
      loading={loading}
      onPress={onPress}
      style={style}
    />
  );
}
