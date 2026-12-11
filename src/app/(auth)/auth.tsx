import { useEffect, useState } from 'react';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { GoogleSignInButton } from '@/components/auth/google-sign-in-button';
import { BrandMark } from '@/components/brand/brand-mark';
import { DecorativeBackground } from '@/components/design/decorative-background';
import { ThemedText } from '@/components/themed-text';
import { Palette } from '@/constants/theme';
import { useJourney } from '@/providers/journey-provider';
import { authService } from '@/services/auth-service';
import { getSelectedProfile, type JourneySnapshot } from '@/types/journey';

function getParentDestination(journey: JourneySnapshot): Href {
  if (journey.profiles.length === 0) return '/profiles/new';
  if (getSelectedProfile(journey)) return '/home';
  return '/profiles';
}

export default function ParentAuthScreen() {
  const { beginDemoSession, beginGoogleSession } = useJourney();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [message, setMessage] = useState('');
  const googleConfigured = authService.googleConfigured();
  const busy = googleLoading || demoLoading;

  useEffect(() => {
    if (__DEV__ && !googleConfigured) {
      // Technical setup detail for developers only. People using the app never see it.
      console.warn(authService.googleConfigurationMessage());
    }
  }, [googleConfigured]);

  async function handleGoogleSignIn() {
    setGoogleLoading(true);
    setMessage('');
    try {
      const identity = await authService.signInWithGoogle();
      const signedInJourney = await beginGoogleSession(identity);
      router.replace(getParentDestination(signedInJourney));
    } catch (authError) {
      setMessage(
        authError instanceof Error
          ? authError.message
          : 'Google sign-in could not be completed. No account was changed.',
      );
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleDemoMode() {
    setDemoLoading(true);
    setMessage('');
    try {
      const demoJourney = await beginDemoSession();
      router.replace(getParentDestination(demoJourney));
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
    <DecorativeBackground variant="parent">
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.content}>
          <View style={styles.logoRow}>
            <BrandMark size={44} />
            <ThemedText style={styles.logoText}>Little Deen</ThemedText>
          </View>

          <View style={styles.card}>
            <View style={styles.heading}>
              <ThemedText style={styles.eyebrow}>PARENT SPACE</ThemedText>
              <ThemedText type="subtitle" style={styles.title}>
                {"Bismillah, let's begin"}
              </ThemedText>
              <ThemedText type="small" style={styles.subtitle}>
                Sign in and set up profiles for your little ones. No child account needed.
              </ThemedText>
            </View>

            <View style={styles.actions}>
              <GoogleSignInButton
                disabled={!googleConfigured || busy}
                loading={googleLoading}
                onPress={handleGoogleSignIn}
              />
              {!googleConfigured ? (
                <ThemedText type="small" style={styles.note}>
                  {"Google sign-in isn't available yet. Try demo mode."}
                </ThemedText>
              ) : null}
              {message ? (
                <ThemedText accessibilityRole="alert" style={styles.error}>
                  {message}
                </ThemedText>
              ) : null}
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <ThemedText type="small" style={styles.dividerText}>
                OR
              </ThemedText>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Try demo mode"
              accessibilityState={{ disabled: googleLoading || demoLoading, busy: demoLoading }}
              disabled={busy}
              onPress={handleDemoMode}
              style={({ pressed }) => [styles.demoButton, pressed && styles.demoPressed]}>
              <ThemedText style={styles.demoText}>
                {demoLoading ? 'Starting…' : 'Try demo mode'}
              </ThemedText>
            </Pressable>
          </View>

          <ThemedText type="small" style={styles.footer}>
            Profiles stay safely on this device.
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
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    gap: 16,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  logoText: {
    color: Palette.brandPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  card: {
    gap: 16,
    borderRadius: 28,
    backgroundColor: Palette.canvas,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 22,
    shadowColor: Palette.textPrimary,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  heading: {
    gap: 6,
  },
  eyebrow: {
    color: Palette.brandPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  title: {
    color: Palette.textPrimary,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
  },
  subtitle: {
    color: Palette.textSecondary,
    lineHeight: 20,
  },
  actions: {
    gap: 8,
  },
  note: {
    color: Palette.textSecondary,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
  },
  error: {
    color: Palette.feedbackErrorText,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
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
    color: Palette.textSecondary,
    fontSize: 11,
  },
  demoButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  demoPressed: {
    backgroundColor: Palette.surfaceMint,
  },
  demoText: {
    color: Palette.brandPrimary,
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  footer: {
    color: Palette.textSecondary,
    lineHeight: 18,
    textAlign: 'center',
  },
});
