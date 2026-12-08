import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { FormContainer } from '@/components/design/form-container';
import { InputField } from '@/components/design/input-field';
import { PrimaryButton } from '@/components/design/primary-button';
import { SecondaryButton } from '@/components/design/secondary-button';
import { SectionHeader } from '@/components/design/section-header';
import { ThemedText } from '@/components/themed-text';
import { authService } from '@/services/auth-service';
import { useJourney } from '@/providers/journey-provider';
import { Palette } from '@/constants/theme';

type AuthMode = 'sign-in' | 'create-account';

function validateEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export default function ParentAuthScreen() {
  const { beginDemoSession } = useJourney();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [message, setMessage] = useState('');

  async function handleSubmit() {
    const nextEmailError = validateEmail(email) ? '' : 'Enter a valid parent email address.';
    const nextPasswordError =
      password.length >= 8 ? '' : 'Use at least 8 characters for the password.';
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setMessage('');
    if (nextEmailError || nextPasswordError) return;

    setLoading(true);
    try {
      const result =
        mode === 'sign-in'
          ? await authService.signInWithEmail(email.trim(), password)
          : await authService.createAccount(email.trim(), password);
      setMessage(result.message);
      setPassword('');
    } catch (submitError) {
      setMessage(
        submitError instanceof Error
          ? submitError.message
          : 'Parent sign-in is unavailable. No account was created.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    try {
      setMessage((await authService.signInWithGoogle()).message);
    } catch (authError) {
      setMessage(
        authError instanceof Error
          ? authError.message
          : 'Google sign-in is unavailable. No account was created.',
      );
    }
  }

  async function handleForgotPassword() {
    if (!validateEmail(email)) {
      setEmailError('Enter your email first. Password recovery is not connected yet.');
      return;
    }
    setEmailError('');
    setMessage((await authService.requestPasswordReset(email.trim())).message);
  }

  async function handleDemoMode() {
    setDemoLoading(true);
    setMessage('');
    try {
      await beginDemoSession();
      router.replace('/');
    } catch (demoError) {
      setMessage(
        demoError instanceof Error
          ? demoError.message
          : 'Demo mode could not be saved on this device.',
      );
      setDemoLoading(false);
    }
  }

  return (
    <DecorativeBackground>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.logoRow}>
            <View style={styles.logoMark}>
              <View style={styles.logoCrescent} />
              <View style={styles.logoCutout} />
            </View>
            <ThemedText style={styles.logoText}>Little Deen</ThemedText>
          </View>

          <View style={styles.card}>
            <SectionHeader
              eyebrow="FOR PARENTS"
              title="A gentle start for your family"
              description="Parents manage the account and profiles. Children do not need an email or account."
            />

            <View style={styles.modeSwitch} accessibilityRole="tablist">
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'sign-in' }}
                onPress={() => {
                  setMode('sign-in');
                  setMessage('');
                }}
                style={[styles.modeButton, mode === 'sign-in' && styles.modeSelected]}>
                <ThemedText style={[styles.modeText, mode === 'sign-in' && styles.modeTextSelected]}>
                  Sign In
                </ThemedText>
              </Pressable>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === 'create-account' }}
                onPress={() => {
                  setMode('create-account');
                  setMessage('');
                }}
                style={[styles.modeButton, mode === 'create-account' && styles.modeSelected]}>
                <ThemedText
                  style={[
                    styles.modeText,
                    mode === 'create-account' && styles.modeTextSelected,
                  ]}>
                  Create Account
                </ThemedText>
              </Pressable>
            </View>

            <FormContainer onSubmit={() => void handleSubmit()}>
              <InputField
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                label="Parent email"
                placeholder="you@example.com"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setEmailError('');
                }}
                error={emailError}
              />
              <InputField
                autoCapitalize="none"
                autoComplete="off"
                label="Password"
                placeholder="At least 8 characters"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setPasswordError('');
                }}
                error={passwordError}
                trailingAction={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword((visible) => !visible)}
                    style={styles.showPassword}>
                    <ThemedText type="smallBold" style={styles.showPasswordText}>
                      {showPassword ? 'Hide' : 'Show'}
                    </ThemedText>
                  </Pressable>
                }
              />

              {message ? (
                <ThemedText accessibilityRole="alert" style={styles.message}>
                  {message}
                </ThemedText>
              ) : null}

              <PrimaryButton loading={loading} onPress={handleSubmit}>
                {mode === 'sign-in' ? 'Sign In' : 'Create Account'}
              </PrimaryButton>
            </FormContainer>

            <Pressable
              accessibilityRole="button"
              onPress={handleForgotPassword}
              style={styles.forgotButton}>
              <ThemedText type="smallBold" style={styles.forgotText}>
                Forgot password?
              </ThemedText>
            </Pressable>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <ThemedText type="small" style={styles.dividerText}>
                OR
              </ThemedText>
              <View style={styles.dividerLine} />
            </View>

            <SecondaryButton onPress={handleGoogle}>Continue with Google</SecondaryButton>
            <ThemedText type="small" style={styles.providerNote}>
              Real sign-in, account creation, password recovery, and Google sign-in are not
              configured yet. These actions will never report a successful login.
            </ThemedText>

            <View style={styles.demoPanel}>
              <ThemedText style={styles.demoTitle}>Try demo parent mode</ThemedText>
              <ThemedText type="small" style={styles.demoBody}>
                Demo mode saves a local parent session and child profiles on this device only.
                It is not a real account and is not backed up.
              </ThemedText>
              <PrimaryButton loading={demoLoading} onPress={handleDemoMode}>
                Continue in demo mode
              </PrimaryButton>
            </View>
          </View>

          <ThemedText type="small" style={styles.footer}>
            Your child can use a learning profile without an email address.
          </ThemedText>
        </View>
      </ScrollView>
    </DecorativeBackground>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  content: {
    width: '100%',
    maxWidth: 520,
    gap: 18,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 14,
  },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: Palette.plum,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCrescent: {
    width: 20,
    height: 20,
    borderRadius: 11,
    backgroundColor: Palette.sunshine,
  },
  logoCutout: {
    position: 'absolute',
    width: 16,
    height: 16,
    top: 7,
    left: 17,
    borderRadius: 9,
    backgroundColor: Palette.plum,
  },
  logoText: {
    color: Palette.plum,
    fontSize: 22,
    fontWeight: '900',
  },
  card: {
    gap: 16,
    borderRadius: 28,
    backgroundColor: '#FFFEFA',
    padding: 22,
    shadowColor: Palette.plum,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  modeSwitch: {
    flexDirection: 'row',
    gap: 8,
    padding: 5,
    borderRadius: 18,
    backgroundColor: '#F2ECF8',
  },
  modeButton: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 14,
  },
  modeSelected: {
    backgroundColor: Palette.white,
  },
  modeText: {
    color: Palette.muted,
    fontSize: 13,
    textAlign: 'center',
  },
  modeTextSelected: {
    color: Palette.plum,
    fontWeight: '800',
  },
  showPassword: {
    minWidth: 46,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  showPasswordText: {
    color: Palette.garden,
  },
  message: {
    color: '#9D3E40',
    fontSize: 13,
    lineHeight: 19,
  },
  forgotButton: {
    alignSelf: 'flex-end',
    minHeight: 42,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  forgotText: {
    color: Palette.garden,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Palette.border,
  },
  dividerText: {
    color: Palette.muted,
    fontSize: 11,
  },
  providerNote: {
    color: Palette.muted,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  demoPanel: {
    gap: 10,
    borderRadius: 20,
    backgroundColor: '#E8F4E9',
    padding: 16,
  },
  demoTitle: {
    color: Palette.plum,
    fontSize: 16,
    fontWeight: '800',
  },
  demoBody: {
    color: Palette.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    color: Palette.muted,
    textAlign: 'center',
    marginBottom: 12,
  },
});
