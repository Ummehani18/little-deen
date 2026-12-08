import { useState } from 'react';
import { router, type Href } from 'expo-router';
import { OfficialSocialButton } from 'react-native-nitro-auth/official-buttons';
import { Image, ScrollView, StyleSheet, View } from 'react-native';

import { DecorativeBackground } from '@/components/design/decorative-background';
import { PrimaryButton } from '@/components/design/primary-button';
import { SectionHeader } from '@/components/design/section-header';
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
          <Image
            source={require('../../assets/images/storybook-garden-wide.jpg')}
            resizeMode="cover"
            accessibilityLabel="A quiet storybook garden"
            style={styles.heroImage}
          />

          <View style={styles.card}>
            <SectionHeader
              eyebrow="PARENT SPACE"
              title="A gentle start for your family"
              description="Parents sign in and manage family profiles. Children use separate learning spaces without needing an account."
            />

            <View style={styles.googleArea}>
              <OfficialSocialButton
                provider="google"
                appearance="light"
                shape="rectangular"
                disabled={!googleConfigured || googleLoading || demoLoading}
                loading={googleLoading}
                onPress={handleGoogleSignIn}
                style={styles.googleButton}
              />
              {!googleConfigured ? (
                <ThemedText type="small" style={styles.setupNote}>
                  {authService.googleConfigurationMessage()}
                </ThemedText>
              ) : (
                <ThemedText type="small" style={styles.providerNote}>
                  Google verifies the parent sign-in on this device. Profiles stay local and are
                  not backed up or synced.
                </ThemedText>
              )}
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <ThemedText type="small" style={styles.dividerText}>
                OR
              </ThemedText>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.demoPanel}>
              <ThemedText style={styles.demoTitle}>Try demo parent mode</ThemedText>
              <ThemedText type="small" style={styles.demoBody}>
                Demo mode is separate from Google sign-in. It stores child profiles on this device
                only and does not verify a parent account.
              </ThemedText>
              <PrimaryButton
                disabled={googleLoading}
                loading={demoLoading}
                onPress={handleDemoMode}>
                Continue in demo mode
              </PrimaryButton>
            </View>

            {message ? (
              <ThemedText accessibilityRole="alert" style={styles.message}>
                {message}
              </ThemedText>
            ) : null}
          </View>

          <ThemedText type="small" style={styles.footer}>
            Child profiles remain on this device. There is no cloud backup or server account.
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
  heroImage: {
    width: '100%',
    height: 180,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: Palette.white,
  },
  logoMark: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: Palette.ocean,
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
    backgroundColor: Palette.ocean,
  },
  logoText: {
    color: Palette.ocean,
    fontSize: 22,
    fontWeight: '900',
  },
  card: {
    gap: 20,
    borderRadius: 28,
    backgroundColor: Palette.white,
    padding: 22,
    shadowColor: Palette.plum,
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  googleArea: {
    gap: 10,
    alignItems: 'center',
  },
  googleButton: {
    width: '100%',
    minHeight: 50,
  },
  setupNote: {
    color: '#8A5132',
    textAlign: 'center',
    lineHeight: 18,
  },
  providerNote: {
    color: Palette.muted,
    textAlign: 'center',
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
    color: Palette.muted,
    fontSize: 11,
  },
  demoPanel: {
    gap: 10,
    borderRadius: 20,
    backgroundColor: Palette.mint,
    padding: 16,
  },
  demoTitle: {
    color: Palette.ocean,
    fontSize: 16,
    fontWeight: '800',
  },
  demoBody: {
    color: Palette.muted,
    fontSize: 12,
    lineHeight: 18,
  },
  message: {
    color: '#9D3E40',
    fontSize: 13,
    lineHeight: 19,
  },
  footer: {
    color: Palette.muted,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 12,
  },
});
