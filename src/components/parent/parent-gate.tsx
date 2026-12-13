import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { SecondaryButton } from '@/components/design/secondary-button';
import { PinPad } from '@/components/parent/pin-pad';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import {
  clearParentPin,
  hasParentPin,
  PIN_LENGTH,
  setParentPin,
  verifyParentPin,
} from '@/services/parent-pin';

type ParentGateProps = {
  ownerKey: string;
  unlocked: boolean;
  onUnlock: () => void;
  /**
   * How a forgotten PIN can be reset. A reset is only allowed after the parent proves who they are:
   * 'google' asks for a fresh Google sign-in and checks it is the same account. 'none' (demo mode)
   * has no parent account to check, so a forgotten PIN cannot be reset from inside the app.
   */
  resetMethod: 'google' | 'none';
  /** Runs the fresh parent check. It must throw, with a readable message, unless it succeeded. */
  verifyParentForReset?: () => Promise<void>;
  children: ReactNode;
};

type GateState = 'checking' | 'create' | 'confirm' | 'enter';

/**
 * Keeps young children out of the Parent Dashboard. The first time, a parent chooses a 4 digit
 * PIN. After that the PIN is asked for each visit. It is a gate against accidental access, not
 * account security.
 */
export function ParentGate({
  ownerKey,
  unlocked,
  onUnlock,
  resetMethod,
  verifyParentForReset,
  children,
}: ParentGateProps) {
  const [state, setState] = useState<GateState>('checking');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [forgotOpen, setForgotOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    hasParentPin(ownerKey).then(
      (exists) => {
        if (!cancelled) setState(exists ? 'enter' : 'create');
      },
      () => {
        if (!cancelled) setState('create');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [ownerKey]);

  async function handleChange(next: string) {
    setPin(next);
    setError('');
    if (next.length < PIN_LENGTH) return;

    setBusy(true);
    try {
      if (state === 'create') {
        setFirstPin(next);
        setState('confirm');
        setPin('');
      } else if (state === 'confirm') {
        if (next === firstPin) {
          await setParentPin(ownerKey, next);
          setFirstPin('');
          setState('enter');
          setPin('');
          onUnlock();
        } else {
          setError('Those PINs did not match. Please start again.');
          setFirstPin('');
          setState('create');
          setPin('');
        }
      } else if (state === 'enter') {
        if (await verifyParentPin(ownerKey, next)) {
          setPin('');
          onUnlock();
        } else {
          setError('That PIN is not right. Please try again.');
          setPin('');
        }
      }
    } catch {
      setError('The PIN could not be saved on this device.');
      setPin('');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifiedReset() {
    if (!verifyParentForReset || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await verifyParentForReset();
      await clearParentPin(ownerKey);
      setPin('');
      setFirstPin('');
      setForgotOpen(false);
      setState('create');
      setNotice('Your account was confirmed and the old PIN was removed. Please choose a new PIN.');
    } catch (resetError) {
      setError(resetError instanceof Error ? resetError.message : 'The PIN could not be reset.');
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) return <>{children}</>;
  if (state === 'checking') return null;

  const copy = {
    create: {
      title: 'Create a parent PIN',
      body: `Choose a ${PIN_LENGTH} digit PIN. It keeps this area for grown-ups.`,
    },
    confirm: { title: 'Enter the PIN again', body: 'Type the same PIN once more to confirm it.' },
    enter: { title: 'Parent PIN', body: 'This area is for parents. Enter your PIN to continue.' },
  }[state];

  return (
    <View style={styles.card} testID="parent-gate">
      <ThemedText accessibilityRole="header" style={styles.title}>
        {copy.title}
      </ThemedText>
      <ThemedText type="small" style={styles.body}>
        {copy.body}
      </ThemedText>
      <PinPad value={pin} onChange={handleChange} disabled={busy} />
      {error ? (
        <ThemedText accessibilityRole="alert" type="small" style={styles.error} testID="parent-gate-error">
          {error}
        </ThemedText>
      ) : null}
      {notice ? (
        <ThemedText accessibilityRole="alert" type="small" style={styles.hint} testID="parent-gate-notice">
          {notice}
        </ThemedText>
      ) : null}
      {state === 'enter' && !forgotOpen ? (
        <SecondaryButton onPress={() => setForgotOpen(true)}>Forgot the PIN?</SecondaryButton>
      ) : null}
      {state === 'enter' && forgotOpen ? (
        <View style={styles.forgot} testID="parent-gate-forgot">
          {resetMethod === 'google' && verifyParentForReset ? (
            <>
              <ThemedText type="small" style={styles.hint}>
                To choose a new PIN, a parent must sign in with the same Google account again.
              </ThemedText>
              <SecondaryButton disabled={busy} onPress={() => void handleVerifiedReset()}>
                Confirm with Google
              </SecondaryButton>
            </>
          ) : (
            <ThemedText type="small" style={styles.hint} testID="parent-gate-no-reset">
              Demo mode has no parent account to confirm, so a forgotten PIN cannot be reset here. Sign in with Google to
              keep a recoverable PIN.
            </ThemedText>
          )}
          <SecondaryButton onPress={() => setForgotOpen(false)}>Cancel</SecondaryButton>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 12,
    padding: 20,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surface,
  },
  title: { color: Palette.textPrimary, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  body: { color: Palette.textSecondary, textAlign: 'center', lineHeight: 20 },
  error: { color: Palette.feedbackErrorText, textAlign: 'center' },
  hint: { color: Palette.textSecondary, textAlign: 'center', lineHeight: 18 },
  forgot: { alignSelf: 'stretch', gap: 10 },
});
