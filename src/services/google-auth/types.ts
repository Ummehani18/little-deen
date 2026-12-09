/**
 * Platform-neutral contract for the Google sign-in adapters.
 *
 * Metro picks `google-auth-adapter.native.ts` on Android/iOS and
 * `google-auth-adapter.web.ts` in the browser. Shared code only depends on this
 * contract, so it never imports the authentication library directly.
 */
export type GoogleAccount = {
  provider: string;
  userId?: string;
  email?: string;
  name?: string;
};

export type GoogleAuthAdapter = {
  /**
   * Returns null when Google sign-in can run on this platform, otherwise a
   * message explaining why it cannot (for example inside Expo Go).
   */
  unavailableReason(): string | null;
  signIn(): Promise<GoogleAccount>;
  /** Restores a saved session. Resolves null when no session can be restored. */
  restore(): Promise<GoogleAccount | null>;
  /** Ends the Google session. Resolves only after the library has cleared it. */
  signOut(): Promise<void>;
  /** Returns the library error code when the error came from the auth library. */
  errorCode(error: unknown): string | null;
};
